import { Router } from 'express'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { badRequest, forbidden, notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import {
  optionalAuth,
  requireAccountType,
  requireAuth,
  requireEmployerContext,
} from '../../middleware/auth.js'

const router = Router()

function mapJob(job: {
  id: string
  postingStatus: string
  expiresAt: Date | null
  firstPublishedAt: Date | null
  employer: { id: string; brandName: string | null; legalName: string; verificationStatus: string; logoUrl: string | null }
  location: { label: string; provinceCode: string | null; address: string | null } | null
  currentPublishedRevision: {
    title: string
    description: string
    salaryMin: number | null
    salaryMax: number | null
    employmentType: string
    experienceLevel: string | null
    category: string | null
    city: string | null
    benefits: string
    requirements: string
  } | null
}) {
  const rev = job.currentPublishedRevision
  return {
    id: job.id,
    title: rev?.title ?? 'Untitled',
    description: rev?.description ?? '',
    requirements: rev?.requirements ?? '',
    benefits: rev?.benefits ?? '',
    salaryMin: rev?.salaryMin ?? null,
    salaryMax: rev?.salaryMax ?? null,
    employmentType: rev?.employmentType ?? 'FullTime',
    experienceLevel: rev?.experienceLevel ?? null,
    category: rev?.category ?? null,
    city: rev?.city ?? job.location?.provinceCode ?? null,
    locationLabel: job.location?.label ?? null,
    address: job.location?.address ?? null,
    postingStatus: job.postingStatus,
    expiresAt: job.expiresAt,
    firstPublishedAt: job.firstPublishedAt,
    employer: {
      id: job.employer.id,
      name: job.employer.brandName ?? job.employer.legalName,
      verificationStatus: job.employer.verificationStatus,
      logoUrl: job.employer.logoUrl,
    },
  }
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const q = z
      .object({
        keyword: z.string().optional(),
        city: z.string().optional(),
        category: z.string().optional(),
        /** Chỉ tin gắn nổi bật trang chủ (CMS featuredOnHome) */
        featured: z
          .enum(['0', '1', 'true', 'false'])
          .optional()
          .transform((v) => v === '1' || v === 'true'),
        sort: z
          .enum(['newest', 'oldest', 'salary_desc', 'salary_asc', 'updated'])
          .default('newest'),
        page: z.coerce.number().int().min(1).default(1),
        pageSize: z.coerce.number().int().min(1).max(50).default(12),
      })
      .parse(req.query)

    const where: Record<string, unknown> = {
      postingStatus: 'Published',
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
        ...(q.featured ? [{ featuredOnHome: true }] : []),
        ...(q.city || q.category
          ? [
              {
                currentPublishedRevision: {
                  is: {
                    ...(q.city ? { city: { contains: q.city } } : {}),
                    ...(q.category ? { category: { contains: q.category } } : {}),
                  },
                },
              },
            ]
          : []),
        ...(q.keyword
          ? [
              {
                OR: [
                  {
                    currentPublishedRevision: {
                      is: {
                        OR: [
                          { title: { contains: q.keyword } },
                          { description: { contains: q.keyword } },
                          { category: { contains: q.keyword } },
                          { city: { contains: q.keyword } },
                        ],
                      },
                    },
                  },
                  { employer: { brandName: { contains: q.keyword } } },
                  { employer: { legalName: { contains: q.keyword } } },
                ],
              },
            ]
          : []),
      ],
    }

    const orderBy =
      q.sort === 'oldest'
        ? [{ firstPublishedAt: 'asc' as const }, { createdAt: 'asc' as const }]
        : q.sort === 'updated'
          ? [{ updatedAt: 'desc' as const }]
          : q.sort === 'salary_desc'
            ? [
                { currentPublishedRevision: { salaryMax: 'desc' as const } },
                { firstPublishedAt: 'desc' as const },
              ]
            : q.sort === 'salary_asc'
              ? [
                  { currentPublishedRevision: { salaryMin: 'asc' as const } },
                  { firstPublishedAt: 'desc' as const },
                ]
              : [{ firstPublishedAt: 'desc' as const }, { createdAt: 'desc' as const }]

    const [total, rows] = await Promise.all([
      prisma.jobPosting.count({ where }),
      prisma.jobPosting.findMany({
        where,
        include: {
          employer: true,
          location: true,
          currentPublishedRevision: true,
        },
        orderBy,
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ])

    res.json({
      success: true,
      data: {
        items: rows.map(mapJob),
        page: q.page,
        pageSize: q.pageSize,
        total,
        sort: q.sort,
        featured: Boolean(q.featured),
      },
    })
  } catch (err) {
    next(err)
  }
})

/** Public — thống kê thị trường việc làm (trang chủ) */
router.get('/market-stats', async (_req, res, next) => {
  try {
    const now = new Date()
    const startOfDay = new Date(now)
    startOfDay.setHours(0, 0, 0, 0)

    const openWhere = {
      postingStatus: 'Published' as const,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    }

    const [openJobs, newJobsToday, hiringCompanies, candidates, brands] = await Promise.all([
      prisma.jobPosting.count({ where: openWhere }),
      prisma.jobPosting.count({
        where: {
          ...openWhere,
          firstPublishedAt: { gte: startOfDay },
        },
      }),
      prisma.jobPosting
        .groupBy({
          by: ['employerId'],
          where: openWhere,
        })
        .then((rows) => rows.length),
      prisma.identityAccount.count({
        where: { accountType: 'Candidate', accountStatus: 'Active' },
      }),
      prisma.featuredBrand.count({ where: { isActive: true } }),
    ])

    res.json({
      success: true,
      data: {
        asOf: now.toISOString(),
        openJobs,
        newJobsToday,
        hiringCompanies,
        candidates,
        brands,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.get(
  '/employer/mine',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const rows = await prisma.jobPosting.findMany({
        where: { employerId: req.employerId! },
        include: {
          employer: true,
          location: true,
          currentPublishedRevision: true,
          revisions: { orderBy: { revisionNumber: 'desc' }, take: 3 },
        },
        orderBy: { updatedAt: 'desc' },
      })
      res.json({ success: true, data: rows })
    } catch (err) {
      next(err)
    }
  },
)

router.get('/:jobId', optionalAuth, async (req, res, next) => {
  try {
    const job = await prisma.jobPosting.findUnique({
      where: { id: String(req.params.jobId) },
      include: {
        employer: true,
        location: true,
        currentPublishedRevision: true,
      },
    })
    if (!job || job.postingStatus !== 'Published') throw notFound('Job not found')
    if (job.expiresAt && job.expiresAt < new Date()) throw notFound('Job expired')

    res.json({ success: true, data: mapJob(job) })
  } catch (err) {
    next(err)
  }
})

router.post(
  '/',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          title: z.string().min(3),
          description: z.string().min(10),
          requirements: z.string().optional(),
          benefits: z.string().optional(),
          employmentType: z.string().default('FullTime'),
          salaryMin: z.number().int().optional(),
          salaryMax: z.number().int().optional(),
          experienceLevel: z.string().optional(),
          category: z.string().optional(),
          city: z.string().optional(),
          locationId: z.string().optional(),
          submitForReview: z.boolean().default(true),
          /** Số ngày đăng tin trước khi hết hạn (7–90). Mặc định 30. */
          expireDays: z.coerce.number().int().min(7).max(90).optional().default(30),
        })
        .parse(req.body)

      const employer = await prisma.employerTenant.findUnique({ where: { id: req.employerId! } })
      if (!employer) throw notFound('Employer not found')

      const publishedCount = await prisma.jobPosting.count({
        where: { employerId: req.employerId!, postingStatus: { in: ['Published', 'PendingReview'] } },
      })
      const isFirst = publishedCount === 0

      if (isFirst && employer.verificationStatus !== 'Verified') {
        throw forbidden('KYC must be verified before first public job posting (W2-04)')
      }

      const expireMs = body.expireDays * 86400000

      const job = await prisma.$transaction(async (tx) => {
        const created = await tx.jobPosting.create({
          data: {
            employerId: req.employerId!,
            locationId: body.locationId,
            postingStatus: body.submitForReview ? 'PendingReview' : 'Draft',
            isFirstPostingForTenant: isFirst,
            expiresAt: new Date(Date.now() + expireMs),
          },
        })

        const revision = await tx.jobRevision.create({
          data: {
            jobId: created.id,
            revisionNumber: 1,
            title: body.title,
            description: body.description,
            requirements: body.requirements ?? '',
            benefits: body.benefits ?? '',
            employmentType: body.employmentType,
            salaryMin: body.salaryMin,
            salaryMax: body.salaryMax,
            experienceLevel: body.experienceLevel,
            category: body.category,
            city: body.city,
            revisionStatus: body.submitForReview ? 'PendingReview' : 'Draft',
            submittedAt: body.submitForReview ? new Date() : null,
            contentPayload: JSON.stringify(body),
          },
        })

        if (body.submitForReview && !isFirst) {
          // Subsequent posts: risk check auto-pass for MVP demo (PROPOSED)
          await tx.jobRiskReview.create({
            data: {
              jobRevisionId: revision.id,
              riskResult: 'Pass',
              ruleSetVersion: 'mvp-demo-1.0',
            },
          })
          const expiresAt = new Date(Date.now() + expireMs)
          return tx.jobPosting.update({
            where: { id: created.id },
            data: {
              postingStatus: 'Published',
              featuredOnHome: true,
              firstPublishedAt: new Date(),
              expiresAt,
              currentPublishedRevisionId: revision.id,
            },
            include: {
              employer: true,
              location: true,
              currentPublishedRevision: true,
            },
          })
        }

        return tx.jobPosting.findUniqueOrThrow({
          where: { id: created.id },
          include: {
            employer: true,
            location: true,
            currentPublishedRevision: true,
            revisions: true,
          },
        })
      })

      await writeAudit({
        actorAccountId: req.user!.accountId,
        actionCode: 'JOB_CREATE',
        objectRef: job.id,
        outcome: 'success',
        tenantId: req.employerId,
      })

      res.status(201).json({ success: true, data: job })
    } catch (err) {
      next(err)
    }
  },
)

/** NTD đóng / tạm dừng / mở lại tin (khi đã tuyển đủ hoặc hết nhu cầu) */
router.patch(
  '/:jobId/status',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          postingStatus: z.enum(['Published', 'Paused', 'Closed']),
          /** Gia hạn thêm N ngày khi mở lại / còn đăng */
          extendDays: z.coerce.number().int().min(7).max(90).optional(),
        })
        .parse(req.body)

      const job = await prisma.jobPosting.findFirst({
        where: { id: String(req.params.jobId), employerId: req.employerId! },
      })
      if (!job) throw notFound('Job not found')

      let expiresAt = job.expiresAt
      if (body.postingStatus === 'Published') {
        if (body.extendDays) {
          expiresAt = new Date(Date.now() + body.extendDays * 86400000)
        } else if (!expiresAt || expiresAt < new Date()) {
          expiresAt = new Date(Date.now() + 30 * 86400000)
        }
      }

      const updated = await prisma.jobPosting.update({
        where: { id: job.id },
        data: {
          postingStatus: body.postingStatus,
          featuredOnHome: body.postingStatus === 'Published' ? job.featuredOnHome : false,
          expiresAt,
          firstPublishedAt:
            body.postingStatus === 'Published' && !job.firstPublishedAt
              ? new Date()
              : job.firstPublishedAt,
        },
        include: {
          currentPublishedRevision: true,
          revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 },
        },
      })

      await writeAudit({
        actorAccountId: req.user!.accountId,
        actionCode: 'JOB_STATUS_UPDATE',
        objectRef: job.id,
        outcome: body.postingStatus,
        tenantId: req.employerId,
      })

      res.json({ success: true, data: updated })
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/:jobId/revisions',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          title: z.string().min(3),
          description: z.string().min(10),
          requirements: z.string().optional(),
          benefits: z.string().optional(),
          employmentType: z.string().optional(),
          salaryMin: z.number().int().optional(),
          salaryMax: z.number().int().optional(),
          experienceLevel: z.string().optional(),
          category: z.string().optional(),
          city: z.string().optional(),
        })
        .parse(req.body)

      const job = await prisma.jobPosting.findFirst({
        where: { id: String(req.params.jobId), employerId: req.employerId! },
        include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
      })
      if (!job) throw notFound('Job not found')
      if (job.postingStatus !== 'Published') {
        throw badRequest('Only published jobs create a pending revision (B-05)')
      }

      const nextNumber = (job.revisions[0]?.revisionNumber ?? 0) + 1
      const revision = await prisma.jobRevision.create({
        data: {
          jobId: job.id,
          revisionNumber: nextNumber,
          title: body.title,
          description: body.description,
          requirements: body.requirements ?? '',
          benefits: body.benefits ?? '',
          employmentType: body.employmentType ?? 'FullTime',
          salaryMin: body.salaryMin,
          salaryMax: body.salaryMax,
          experienceLevel: body.experienceLevel,
          category: body.category,
          city: body.city,
          revisionStatus: 'PendingReview',
          submittedAt: new Date(),
          contentPayload: JSON.stringify(body),
        },
      })

      // Keep published version visible while pending revision awaits CMS (B-05)
      res.status(201).json({
        success: true,
        data: {
          jobId: job.id,
          publishedRevisionId: job.currentPublishedRevisionId,
          pendingRevision: revision,
        },
      })
    } catch (err) {
      next(err)
    }
  },
)

export default router
