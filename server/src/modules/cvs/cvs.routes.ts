import { Router } from 'express'
import { z } from 'zod'
import { badRequest, notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { requireAccountType, requireAuth } from '../../middleware/auth.js'

const router = Router()

router.get('/templates', async (_req, res, next) => {
  try {
    const templates = await prisma.cVTemplate.findMany({
      where: { isActive: true },
      orderBy: { templateName: 'asc' },
    })
    res.json({ success: true, data: templates })
  } catch (err) {
    next(err)
  }
})

router.get('/me', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    const cvs = await prisma.cVDocument.findMany({
      where: { candidateId: profile.id, deletedAt: null },
      include: { template: true },
      orderBy: { updatedAt: 'desc' },
    })
    res.json({ success: true, data: cvs })
  } catch (err) {
    next(err)
  }
})

router.get('/me/:cvId', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    const cv = await prisma.cVDocument.findFirst({
      where: { id: String(req.params.cvId), candidateId: profile.id, deletedAt: null },
      include: { template: true },
    })
    if (!cv) throw notFound('CV not found')

    res.json({ success: true, data: cv })
  } catch (err) {
    next(err)
  }
})

router.post('/me', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().min(1),
        sourceType: z.enum(['Builder', 'Upload']).default('Builder'),
        templateId: z.string().optional(),
        content: z.record(z.string(), z.unknown()).default({}),
        fileUrl: z.string().url().optional(),
        uploadMime: z.string().optional(),
        draftStatus: z.enum(['Draft', 'Ready']).default('Draft'),
        searchVisibility: z.boolean().default(false),
      })
      .parse(req.body)

    if (body.sourceType === 'Builder' && !body.templateId) {
      throw badRequest('templateId required for Builder CV')
    }

    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    if (body.templateId) {
      const tpl = await prisma.cVTemplate.findFirst({
        where: { id: body.templateId, isActive: true },
      })
      if (!tpl) throw notFound('Template not found')
      const isPro =
        tpl.code.startsWith('PRO-') ||
        tpl.schemaRef
          .split(',')
          .map((s) => s.trim())
          .includes('Pro')
      if (isPro) {
        throw badRequest('Mẫu CV Pro cần gói Pro. Thanh toán chưa mở — hãy dùng mẫu miễn phí.')
      }
    }

    const cv = await prisma.cVDocument.create({
      data: {
        candidateId: profile.id,
        sourceType: body.sourceType,
        templateId: body.templateId,
        title: body.title,
        contentJson: JSON.stringify(body.content),
        fileUrl: body.fileUrl,
        uploadMime: body.uploadMime,
        draftStatus: body.draftStatus,
        // CV search visibility defaults private (W2-09)
        searchVisibility: body.searchVisibility,
      },
    })

    if (body.searchVisibility) {
      await prisma.consentRecord.create({
        data: {
          candidateId: profile.id,
          purposeCode: 'CV_SEARCH_OPT_IN',
          granted: true,
          grantedAt: new Date(),
          policyVersion: 'mvp-1',
          captureSurface: 'Web',
        },
      })
    }

    res.status(201).json({ success: true, data: cv })
  } catch (err) {
    next(err)
  }
})

router.patch('/me/:cvId', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().optional(),
        content: z.record(z.string(), z.unknown()).optional(),
        draftStatus: z.enum(['Draft', 'Ready', 'Archived']).optional(),
        searchVisibility: z.boolean().optional(),
      })
      .parse(req.body)

    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    const existing = await prisma.cVDocument.findFirst({
      where: { id: String(req.params.cvId), candidateId: profile.id, deletedAt: null },
    })
    if (!existing) throw notFound('CV not found')

    const cv = await prisma.cVDocument.update({
      where: { id: existing.id },
      data: {
        title: body.title,
        contentJson: body.content ? JSON.stringify(body.content) : undefined,
        draftStatus: body.draftStatus,
        searchVisibility: body.searchVisibility,
      },
    })

    res.json({ success: true, data: cv })
  } catch (err) {
    next(err)
  }
})

/** Danh sách việc đã lưu — để hydrate nút like + trang Việc đã lưu */
router.get('/saved-jobs', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    const rows = await prisma.savedJob.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        job: {
          include: {
            employer: true,
            location: true,
            currentPublishedRevision: true,
          },
        },
      },
    })

    res.json({
      success: true,
      data: {
        items: rows.map((row) => {
          const rev = row.job.currentPublishedRevision
          return {
            jobId: row.jobId,
            createdAt: row.createdAt,
            job: {
              id: row.job.id,
              title: rev?.title ?? 'Untitled',
              description: rev?.description ?? '',
              requirements: rev?.requirements ?? '',
              benefits: rev?.benefits ?? '',
              salaryMin: rev?.salaryMin ?? null,
              salaryMax: rev?.salaryMax ?? null,
              employmentType: rev?.employmentType ?? 'FullTime',
              experienceLevel: rev?.experienceLevel ?? null,
              category: rev?.category ?? null,
              city: rev?.city ?? row.job.location?.provinceCode ?? null,
              locationLabel: row.job.location?.label ?? null,
              address: row.job.location?.address ?? null,
              postingStatus: row.job.postingStatus,
              expiresAt: row.job.expiresAt,
              firstPublishedAt: row.job.firstPublishedAt,
              employer: {
                id: row.job.employer.id,
                name: row.job.employer.brandName ?? row.job.employer.legalName,
                verificationStatus: row.job.employer.verificationStatus,
                logoUrl: row.job.employer.logoUrl,
              },
            },
          }
        }),
        total: rows.length,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/saved-jobs/:jobId', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    const job = await prisma.jobPosting.findUnique({ where: { id: String(req.params.jobId) } })
    if (!job || job.postingStatus !== 'Published') throw notFound('Job not found')

    const saved = await prisma.savedJob.upsert({
      where: {
        candidateId_jobId: { candidateId: profile.id, jobId: job.id },
      },
      create: { candidateId: profile.id, jobId: job.id },
      update: {},
    })

    res.status(201).json({ success: true, data: saved })
  } catch (err) {
    next(err)
  }
})

router.delete('/saved-jobs/:jobId', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw notFound('Profile not found')

    await prisma.savedJob.deleteMany({
      where: { candidateId: profile.id, jobId: String(req.params.jobId) },
    })
    res.json({ success: true, data: { removed: true } })
  } catch (err) {
    next(err)
  }
})

export default router
