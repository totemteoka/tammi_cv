import { Router } from 'express'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import {
  requireAccountType,
  requireAuth,
  requireEmployerContext,
} from '../../middleware/auth.js'

const router = Router()

function confirmationCode() {
  return `TJ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

router.post('/', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const body = z
      .object({
        jobId: z.string().min(1),
        cvId: z.string().min(1),
        screeningAnswers: z
          .array(z.object({ questionId: z.string(), answerValue: z.string() }))
          .default([]),
        sourceChannel: z.string().default('Web'),
      })
      .parse(req.body)

    const profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!profile) throw forbidden('Candidate profile required')

    const job = await prisma.jobPosting.findUnique({
      where: { id: body.jobId },
      include: { currentPublishedRevision: true },
    })
    if (!job || job.postingStatus !== 'Published') throw notFound('Job not available')
    if (job.expiresAt && job.expiresAt < new Date()) {
      throw badRequest('Job expired — application rejected (AC-CAN-005)')
    }

    const cv = await prisma.cVDocument.findFirst({
      where: { id: body.cvId, candidateId: profile.id, deletedAt: null },
    })
    if (!cv) throw notFound('CV not found')
    if (cv.draftStatus === 'Draft') throw badRequest('CV must be Ready before apply')

    const existing = await prisma.application.findUnique({
      where: { candidateId_jobId: { candidateId: profile.id, jobId: job.id } },
    })
    if (existing) throw conflict('Already applied to this job (W2-11 / AC-CAN-002)')

    const application = await prisma.$transaction(async (tx) => {
      const snapshot = await tx.cVSnapshot.create({
        data: {
          sourceCvId: cv.id,
          candidateId: profile.id,
          snapshotJson: JSON.stringify({
            title: cv.title,
            sourceType: cv.sourceType,
            templateId: cv.templateId,
            contentJson: JSON.parse(cv.contentJson || '{}'),
            fileUrl: cv.fileUrl,
          }),
        },
      })

      const app = await tx.application.create({
        data: {
          candidateId: profile.id,
          jobId: job.id,
          employerId: job.employerId,
          snapshotId: snapshot.id,
          canonicalStatus: 'Submitted',
          sourceChannel: body.sourceChannel,
          confirmationCode: confirmationCode(),
          screeningAnswers: {
            create: body.screeningAnswers.map((a) => ({
              questionId: a.questionId,
              answerValue: a.answerValue,
            })),
          },
          history: {
            create: {
              toStatus: 'Submitted',
              changedBy: req.user!.accountId,
              publicVisibility: true,
              note: 'Ứng viên nộp hồ sơ',
            },
          },
        },
        include: { snapshot: true, history: true },
      })

      await tx.notification.create({
        data: {
          recipientId: req.user!.accountId,
          eventType: 'APPLICATION_SUBMITTED',
          channel: 'Jobs',
          title: 'Nộp hồ sơ thành công',
          body: `Mã xác nhận: ${app.confirmationCode}. Nhà tuyển dụng đã nhận được hồ sơ của bạn.`,
          deliveryStatus: 'Sent',
          lastAttemptAt: new Date(),
        },
      })

      const members = await tx.employerMembership.findMany({
        where: { employerId: job.employerId, membershipStatus: 'Active' },
        select: { employerAccountId: true },
      })
      const jobTitle = job.currentPublishedRevision?.title ?? 'tin tuyển dụng'
      const candidateName = profile.displayName || 'Ứng viên'
      if (members.length > 0) {
        await tx.notification.createMany({
          data: members.map((m) => ({
            recipientId: m.employerAccountId,
            eventType: 'NEW_APPLICATION',
            channel: 'Jobs' as const,
            title: 'Có ứng viên mới ứng tuyển',
            body: `${candidateName} đã ứng tuyển vào “${jobTitle}”. Mã hồ sơ: ${app.confirmationCode}`,
            deliveryStatus: 'Queued' as const,
            // Dùng để mở đúng hồ sơ từ chuông thông báo
            providerMessageRef: app.id,
          })),
        })
      }

      return app
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'APPLICATION_SUBMIT',
      objectRef: application.id,
      outcome: 'success',
      tenantId: job.employerId,
    })

    res.status(201).json({ success: true, data: application })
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

    const rows = await prisma.application.findMany({
      where: { candidateId: profile.id },
      include: {
        job: {
          include: {
            employer: true,
            currentPublishedRevision: true,
          },
        },
        history: { orderBy: { changedAt: 'asc' } },
      },
      orderBy: { submittedAt: 'desc' },
    })

    res.json({ success: true, data: rows })
  } catch (err) {
    next(err)
  }
})

router.get(
  '/employer',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const jobId = typeof req.query.jobId === 'string' ? req.query.jobId : undefined
      const rows = await prisma.application.findMany({
        where: {
          employerId: req.employerId!,
          ...(jobId ? { jobId } : {}),
        },
        include: {
          candidate: { select: { id: true, displayName: true, headline: true } },
          snapshot: true,
          history: { orderBy: { changedAt: 'desc' }, take: 5 },
          job: { include: { currentPublishedRevision: true } },
        },
        orderBy: { submittedAt: 'desc' },
      })

      // Mask contact by default — contact unlock is a separate flow
      const masked = rows.map((row) => ({
        ...row,
        candidate: {
          ...row.candidate,
          contactMasked: true,
        },
        snapshot: {
          id: row.snapshot.id,
          capturedAt: row.snapshot.capturedAt,
          preview: JSON.parse(row.snapshot.snapshotJson),
        },
      }))

      res.json({ success: true, data: masked })
    } catch (err) {
      next(err)
    }
  },
)

router.patch(
  '/:applicationId/status',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          status: z.enum([
            'Submitted',
            'Viewed',
            'Screening',
            'Interview',
            'Offer',
            'Hired',
            'Rejected',
          ]),
          note: z.string().optional(),
          publicVisibility: z.boolean().default(true),
        })
        .parse(req.body)

      const app = await prisma.application.findFirst({
        where: { id: String(req.params.applicationId), employerId: req.employerId! },
      })
      if (!app) throw notFound('Application not found')

      const updated = await prisma.$transaction(async (tx) => {
        const next = await tx.application.update({
          where: { id: app.id },
          data: { canonicalStatus: body.status },
        })
        await tx.applicationStatusHistory.create({
          data: {
            applicationId: app.id,
            fromStatus: app.canonicalStatus,
            toStatus: body.status,
            changedBy: req.user!.accountId,
            publicVisibility: body.publicVisibility,
            note: body.note,
          },
        })
        return next
      })

      res.json({ success: true, data: updated })
    } catch (err) {
      next(err)
    }
  },
)

export default router
