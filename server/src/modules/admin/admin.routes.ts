import { Router } from 'express'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { badRequest, notFound } from '../../lib/errors.js'
import { normalizePhone } from '../../lib/phone.js'
import { prisma } from '../../lib/prisma.js'
import { requireAccountType, requireAuth } from '../../middleware/auth.js'

function phoneSearchVariants(raw: string) {
  const normalized = normalizePhone(raw)
  const digits = raw.replace(/\D/g, '')
  const variants = new Set<string>([normalized, raw.trim()])
  if (digits) {
    variants.add(digits)
    if (digits.startsWith('0')) variants.add(`+84${digits.slice(1)}`)
    if (digits.startsWith('84')) variants.add(`+${digits}`)
    if (!digits.startsWith('0') && !digits.startsWith('84')) variants.add(`+84${digits}`)
  }
  return { normalized, digits, variants: [...variants].filter(Boolean) }
}

const jobContentSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(8000),
  requirements: z.string().trim().max(4000).optional().default(''),
  benefits: z.string().trim().max(4000).optional().default(''),
  employmentType: z.string().trim().max(40).optional().default('FullTime'),
  salaryMin: z.number().int().nonnegative().nullable().optional(),
  salaryMax: z.number().int().nonnegative().nullable().optional(),
  experienceLevel: z.string().trim().max(80).nullable().optional(),
  category: z.string().trim().max(120).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  postingStatus: z
    .enum(['Draft', 'PendingReview', 'Published', 'Paused', 'Closed', 'Expired', 'Rejected'])
    .optional(),
  featuredOnHome: z.boolean().optional(),
})

async function resolveCmsEmployer() {
  const employer = await prisma.employerTenant.findFirst({
    where: { verificationStatus: 'Verified' },
    include: { locations: { take: 1 } },
    orderBy: { createdAt: 'asc' },
  })
  if (!employer) throw badRequest('Chưa có doanh nghiệp Verified để gắn tin. Duyệt KYC trước.')
  return employer
}

/** Gia hạn nếu tin đã hết hạn — nếu không, public list (expiresAt > now) sẽ không hiện */
function ensureFreshExpiry(expiresAt: Date | null | undefined, days = 30) {
  const now = Date.now()
  if (expiresAt && expiresAt.getTime() > now) return expiresAt
  return new Date(now + days * 86400000)
}

const router = Router()

router.use(requireAuth, requireAccountType('CmsStaff'))

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [pendingKyc, pendingJobs, pendingRevisions, pendingOrders, applications, consultNew] =
      await Promise.all([
        prisma.employerKYC.count({ where: { reviewStatus: { in: ['Submitted', 'InReview'] } } }),
        prisma.jobPosting.count({ where: { postingStatus: 'PendingReview' } }),
        prisma.jobRevision.count({ where: { revisionStatus: 'PendingReview' } }),
        prisma.order.count({ where: { status: { in: ['EvidenceUploaded', 'UnderReview'] } } }),
        prisma.application.count(),
        prisma.consultLead.count({ where: { status: 'New' } }),
      ])

    res.json({
      success: true,
      data: {
        pendingKyc,
        pendingJobs,
        pendingRevisions,
        pendingOrders,
        applications,
        consultNew,
      },
    })
  } catch (err) {
    next(err)
  }
})

/** Tra cứu ứng viên theo SĐT */
router.get('/lookup/candidates', async (req, res, next) => {
  try {
    const phoneRaw = typeof req.query.phone === 'string' ? req.query.phone.trim() : ''
    if (!phoneRaw || phoneRaw.replace(/\D/g, '').length < 8) {
      throw badRequest('Nhập số điện thoại ứng viên (ít nhất 8 số)')
    }
    const { digits, variants } = phoneSearchVariants(phoneRaw)

    const accounts = await prisma.identityAccount.findMany({
      where: {
        accountType: 'Candidate',
        OR: [
          { phone: { in: variants } },
          { phone: { contains: digits.slice(-9) } },
        ],
      },
      include: {
        candidateProfile: true,
      },
      take: 20,
      orderBy: { updatedAt: 'desc' },
    })

    const data = await Promise.all(
      accounts.map(async (acc) => {
        const profile = acc.candidateProfile
        const [cvCount, appCount] = profile
          ? await Promise.all([
              prisma.cVDocument.count({ where: { candidateId: profile.id, deletedAt: null } }),
              prisma.application.count({ where: { candidateId: profile.id } }),
            ])
          : [0, 0]
        return {
          accountId: acc.id,
          phone: acc.phone,
          email: acc.email,
          accountStatus: acc.accountStatus,
          lastLoginAt: acc.lastLoginAt,
          createdAt: acc.createdAt,
          profile: profile
            ? {
                id: profile.id,
                displayName: profile.displayName,
                headline: profile.headline,
                currentCity: profile.currentCity,
                experienceYears: profile.experienceYears,
                expectedSalaryMin: profile.expectedSalaryMin,
                expectedSalaryMax: profile.expectedSalaryMax,
                preferredIndustries: (() => {
                  try {
                    return JSON.parse(profile.preferredIndustries) as string[]
                  } catch {
                    return [] as string[]
                  }
                })(),
                profileUpdatedAt: profile.profileUpdatedAt,
              }
            : null,
          cvCount,
          applicationCount: appCount,
        }
      }),
    )

    res.json({ success: true, data: { query: phoneRaw, count: data.length, items: data } })
  } catch (err) {
    next(err)
  }
})

/** Tra cứu doanh nghiệp theo SĐT chủ / HR */
router.get('/lookup/employers', async (req, res, next) => {
  try {
    const phoneRaw = typeof req.query.phone === 'string' ? req.query.phone.trim() : ''
    if (!phoneRaw || phoneRaw.replace(/\D/g, '').length < 8) {
      throw badRequest('Nhập số điện thoại doanh nghiệp (ít nhất 8 số)')
    }
    const { digits, variants } = phoneSearchVariants(phoneRaw)

    const accounts = await prisma.identityAccount.findMany({
      where: {
        accountType: 'Employer',
        OR: [
          { phone: { in: variants } },
          { phone: { contains: digits.slice(-9) } },
        ],
      },
      include: {
        employerMemberships: {
          where: { membershipStatus: 'Active' },
          include: {
            employer: {
              include: {
                kycCases: { orderBy: { createdAt: 'desc' }, take: 1 },
                _count: { select: { jobPostings: true, memberships: true } },
              },
            },
          },
        },
      },
      take: 20,
      orderBy: { updatedAt: 'desc' },
    })

    const data = accounts.map((acc) => ({
      accountId: acc.id,
      phone: acc.phone,
      email: acc.email,
      accountStatus: acc.accountStatus,
      lastLoginAt: acc.lastLoginAt,
      createdAt: acc.createdAt,
      employers: acc.employerMemberships.map((m) => ({
        membershipRole: m.role,
        employerId: m.employer.id,
        legalName: m.employer.legalName,
        brandName: m.employer.brandName,
        taxCode: m.employer.taxCode,
        representative: m.employer.representative,
        verificationStatus: m.employer.verificationStatus,
        jobCount: m.employer._count.jobPostings,
        memberCount: m.employer._count.memberships,
        latestKyc: m.employer.kycCases[0]
          ? {
              id: m.employer.kycCases[0].id,
              reviewStatus: m.employer.kycCases[0].reviewStatus,
              reviewNote: m.employer.kycCases[0].reviewNote,
              decisionAt: m.employer.kycCases[0].decisionAt,
            }
          : null,
      })),
    }))

    res.json({ success: true, data: { query: phoneRaw, count: data.length, items: data } })
  } catch (err) {
    next(err)
  }
})

/** Chi tiết tài khoản sau tra cứu — CV / tin / cảnh báo */
router.get('/accounts/:accountId', async (req, res, next) => {
  try {
    const accountId = String(req.params.accountId)
    const account = await prisma.identityAccount.findUnique({
      where: { id: accountId },
      include: {
        candidateProfile: true,
        employerMemberships: {
          where: { membershipStatus: 'Active' },
          include: {
            employer: {
              include: {
                kycCases: { orderBy: { createdAt: 'desc' }, take: 3 },
              },
            },
          },
        },
      },
    })
    if (!account) throw notFound('Account not found')
    if (account.accountType === 'CmsStaff') throw badRequest('Không quản trị tài khoản CMS tại đây')

    const warnings = await prisma.notification.findMany({
      where: {
        recipientId: account.id,
        eventType: { in: ['CMS_WARN_UPDATE_PROFILE', 'CMS_WARN_GENERAL'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })

    if (account.accountType === 'Candidate') {
      const profile = account.candidateProfile
      const [cvs, applications] = profile
        ? await Promise.all([
            prisma.cVDocument.findMany({
              where: { candidateId: profile.id, deletedAt: null },
              include: { template: { select: { templateName: true, code: true } } },
              orderBy: { updatedAt: 'desc' },
              take: 50,
            }),
            prisma.application.findMany({
              where: { candidateId: profile.id },
              include: {
                snapshot: true,
                screeningAnswers: true,
                history: { orderBy: { changedAt: 'desc' }, take: 8 },
                job: {
                  include: {
                    currentPublishedRevision: { select: { title: true, city: true, category: true } },
                    employer: { select: { legalName: true, brandName: true } },
                  },
                },
              },
              orderBy: { submittedAt: 'desc' },
              take: 50,
            }),
          ])
        : [[], []]

      return res.json({
        success: true,
        data: {
          account: {
            id: account.id,
            phone: account.phone,
            email: account.email,
            accountType: account.accountType,
            accountStatus: account.accountStatus,
            lastLoginAt: account.lastLoginAt,
            createdAt: account.createdAt,
          },
          profile: profile
            ? {
                id: profile.id,
                displayName: profile.displayName,
                headline: profile.headline,
                currentCity: profile.currentCity,
                experienceYears: profile.experienceYears,
                expectedSalaryMin: profile.expectedSalaryMin,
                expectedSalaryMax: profile.expectedSalaryMax,
                preferredIndustries: (() => {
                  try {
                    return JSON.parse(profile.preferredIndustries) as string[]
                  } catch {
                    return [] as string[]
                  }
                })(),
                profileUpdatedAt: profile.profileUpdatedAt,
              }
            : null,
          cvs: cvs.map((cv) => {
            let content: Record<string, unknown> = {}
            try {
              content = JSON.parse(cv.contentJson || '{}') as Record<string, unknown>
            } catch {
              content = {}
            }
            return {
              id: cv.id,
              title: cv.title,
              draftStatus: cv.draftStatus,
              sourceType: cv.sourceType,
              templateName: cv.template?.templateName ?? null,
              templateCode: cv.template?.code ?? null,
              fileUrl: cv.fileUrl,
              searchVisibility: cv.searchVisibility,
              content,
              updatedAt: cv.updatedAt,
              createdAt: cv.createdAt,
            }
          }),
          applications: applications.map((app) => {
            let snapshotPreview: Record<string, unknown> = {}
            try {
              snapshotPreview = JSON.parse(app.snapshot.snapshotJson || '{}') as Record<string, unknown>
            } catch {
              snapshotPreview = {}
            }
            return {
              id: app.id,
              confirmationCode: app.confirmationCode,
              canonicalStatus: app.canonicalStatus,
              submittedAt: app.submittedAt,
              sourceChannel: app.sourceChannel,
              jobTitle: app.job.currentPublishedRevision?.title ?? 'Tin tuyển dụng',
              jobCity: app.job.currentPublishedRevision?.city ?? null,
              jobCategory: app.job.currentPublishedRevision?.category ?? null,
              employerName: app.job.employer.brandName ?? app.job.employer.legalName,
              snapshotPreview,
              screeningAnswers: app.screeningAnswers.map((a) => ({
                questionId: a.questionId,
                answerValue: a.answerValue,
              })),
              history: app.history.map((h) => ({
                fromStatus: h.fromStatus,
                toStatus: h.toStatus,
                note: h.note,
                changedAt: h.changedAt,
              })),
            }
          }),
          jobs: [] as unknown[],
          warnings: warnings.map((w) => ({
            id: w.id,
            eventType: w.eventType,
            title: w.title,
            body: w.body,
            createdAt: w.createdAt,
            deliveryStatus: w.deliveryStatus,
          })),
        },
      })
    }

    // Employer
    const employerIds = account.employerMemberships.map((m) => m.employerId)
    const jobs =
      employerIds.length === 0
        ? []
        : await prisma.jobPosting.findMany({
            where: { employerId: { in: employerIds } },
            include: {
              currentPublishedRevision: true,
              revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 },
              employer: { select: { legalName: true, brandName: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 50,
          })

    res.json({
      success: true,
      data: {
        account: {
          id: account.id,
          phone: account.phone,
          email: account.email,
          accountType: account.accountType,
          accountStatus: account.accountStatus,
          lastLoginAt: account.lastLoginAt,
          createdAt: account.createdAt,
        },
        profile: null,
        cvs: [],
        applications: [],
        employers: account.employerMemberships.map((m) => ({
          membershipRole: m.role,
          employerId: m.employer.id,
          legalName: m.employer.legalName,
          brandName: m.employer.brandName,
          taxCode: m.employer.taxCode,
          representative: m.employer.representative,
          verificationStatus: m.employer.verificationStatus,
          latestKyc: m.employer.kycCases[0]
            ? {
                id: m.employer.kycCases[0].id,
                reviewStatus: m.employer.kycCases[0].reviewStatus,
                reviewNote: m.employer.kycCases[0].reviewNote,
              }
            : null,
        })),
        jobs: jobs.map((job) => {
          const rev = job.currentPublishedRevision ?? job.revisions[0]
          return {
            id: job.id,
            postingStatus: job.postingStatus,
            title: rev?.title ?? 'Tin tuyển dụng',
            city: rev?.city ?? null,
            category: rev?.category ?? null,
            employerName: job.employer.brandName ?? job.employer.legalName,
            updatedAt: job.updatedAt,
            firstPublishedAt: job.firstPublishedAt,
          }
        }),
        warnings: warnings.map((w) => ({
          id: w.id,
          eventType: w.eventType,
          title: w.title,
          body: w.body,
          createdAt: w.createdAt,
          deliveryStatus: w.deliveryStatus,
        })),
      },
    })
  } catch (err) {
    next(err)
  }
})

router.patch('/accounts/:accountId/status', async (req, res, next) => {
  try {
    const body = z
      .object({
        accountStatus: z.enum(['Active', 'Suspended', 'Locked']),
        note: z.string().trim().max(500).optional(),
      })
      .parse(req.body)

    const accountId = String(req.params.accountId)
    const account = await prisma.identityAccount.findUnique({ where: { id: accountId } })
    if (!account) throw notFound('Account not found')
    if (account.accountType === 'CmsStaff') throw badRequest('Không khoá tài khoản CMS tại đây')

    const updated = await prisma.identityAccount.update({
      where: { id: accountId },
      data: { accountStatus: body.accountStatus },
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_ACCOUNT_STATUS',
      objectRef: accountId,
      outcome: body.accountStatus,
      metadata: { note: body.note, phone: account.phone, from: account.accountStatus },
    })

    if (body.accountStatus !== 'Active') {
      await prisma.notification.create({
        data: {
          recipientId: accountId,
          eventType: 'CMS_ACCOUNT_STATUS',
          channel: 'Jobs',
          title:
            body.accountStatus === 'Locked'
              ? 'Tài khoản đã bị khoá'
              : 'Tài khoản bị tạm đình chỉ',
          body:
            body.note ||
            (body.accountStatus === 'Locked'
              ? 'CMS đã khoá tài khoản của bạn. Liên hệ hỗ trợ nếu cần mở lại.'
              : 'CMS đã tạm đình chỉ tài khoản. Vui lòng cập nhật thông tin hoặc liên hệ hỗ trợ.'),
          deliveryStatus: 'Queued',
        },
      })
    } else if (account.accountStatus !== 'Active') {
      await prisma.notification.create({
        data: {
          recipientId: accountId,
          eventType: 'CMS_ACCOUNT_STATUS',
          channel: 'Jobs',
          title: 'Tài khoản đã được mở lại',
          body: body.note || 'CMS đã mở khoá / kích hoạt lại tài khoản của bạn. Bạn có thể đăng nhập bình thường.',
          deliveryStatus: 'Queued',
        },
      })
    }

    res.json({
      success: true,
      data: {
        id: updated.id,
        phone: updated.phone,
        accountStatus: updated.accountStatus,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/accounts/:accountId/warn', async (req, res, next) => {
  try {
    const body = z
      .object({
        kind: z.enum(['update_profile', 'general']).default('update_profile'),
        message: z.string().trim().min(5).max(1000).optional(),
      })
      .parse(req.body)

    const accountId = String(req.params.accountId)
    const account = await prisma.identityAccount.findUnique({ where: { id: accountId } })
    if (!account) throw notFound('Account not found')
    if (account.accountType === 'CmsStaff') throw badRequest('Không gửi cảnh báo tới CMS staff')

    const title =
      body.kind === 'update_profile'
        ? 'Cảnh báo: cần cập nhật thông tin'
        : 'Cảnh báo từ Tammi Jobs CMS'
    const defaultMsg =
      account.accountType === 'Candidate'
        ? 'Hồ sơ / CV của bạn chưa đầy đủ hoặc cần chỉnh sửa. Vui lòng cập nhật để tiếp tục ứng tuyển.'
        : 'Thông tin doanh nghiệp / KYC / tin đăng cần được cập nhật. Vui lòng kiểm tra và bổ sung.'

    const notification = await prisma.notification.create({
      data: {
        recipientId: accountId,
        eventType: body.kind === 'update_profile' ? 'CMS_WARN_UPDATE_PROFILE' : 'CMS_WARN_GENERAL',
        channel: 'Jobs',
        title,
        body: body.message || defaultMsg,
        deliveryStatus: 'Queued',
      },
    })

    await prisma.supportCase.create({
      data: {
        caseType: body.kind === 'update_profile' ? 'WarnUpdateProfile' : 'WarnGeneral',
        subjectRef: accountId,
        status: 'Open',
        reporterId: req.user!.accountId,
        resolution: body.message || defaultMsg,
      },
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_ACCOUNT_WARN',
      objectRef: accountId,
      outcome: body.kind,
      metadata: { notificationId: notification.id, phone: account.phone },
    })

    res.status(201).json({
      success: true,
      data: {
        id: notification.id,
        title: notification.title,
        body: notification.body,
        createdAt: notification.createdAt,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.get('/kyc', async (_req, res, next) => {
  try {
    // Backfill: DN đã tạo nhưng chưa có KYC case (đăng ký trước khi gắn KYC)
    const missing = await prisma.employerTenant.findMany({
      where: { kycCases: { none: {} } },
      select: {
        id: true,
        taxCode: true,
        verificationStatus: true,
      },
    })
    for (const e of missing) {
      const approved = e.verificationStatus === 'Verified'
      await prisma.employerKYC.create({
        data: {
          employerId: e.id,
          documentRefs: JSON.stringify(e.taxCode ? [`mst:${e.taxCode}`] : ['backfill']),
          reviewStatus: approved ? 'Approved' : 'Submitted',
          reviewNote: approved
            ? 'Backfill — DN đã Verified'
            : 'Backfill — chờ CMS duyệt',
          decisionAt: approved ? new Date() : null,
        },
      })
    }

    const rows = await prisma.employerKYC.findMany({
      include: {
        employer: {
          include: {
            memberships: {
              where: { membershipStatus: 'Active' },
              include: {
                account: { select: { phone: true, email: true } },
              },
              take: 3,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    res.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        reviewStatus: row.reviewStatus,
        reviewNote: row.reviewNote,
        createdAt: row.createdAt,
        decisionAt: row.decisionAt,
        documentRefs: row.documentRefs,
        employer: {
          id: row.employer.id,
          legalName: row.employer.legalName,
          brandName: row.employer.brandName,
          taxCode: row.employer.taxCode,
          representative: row.employer.representative,
          verificationStatus: row.employer.verificationStatus,
          description: row.employer.description,
          ownerPhone: row.employer.memberships[0]?.account.phone ?? null,
          ownerEmail: row.employer.memberships[0]?.account.email ?? null,
        },
      })),
    })
  } catch (err) {
    next(err)
  }
})

router.post('/kyc/:caseId/decision', async (req, res, next) => {
  try {
    const body = z
      .object({
        decision: z.enum(['Approved', 'Rejected', 'NeedMoreInfo']),
        reviewNote: z.string().optional(),
      })
      .parse(req.body)

    const kyc = await prisma.employerKYC.findUnique({ where: { id: req.params.caseId } })
    if (!kyc) throw notFound('KYC case not found')

    const updated = await prisma.$transaction(async (tx) => {
      const caseRow = await tx.employerKYC.update({
        where: { id: kyc.id },
        data: {
          reviewStatus: body.decision,
          reviewNote: body.reviewNote,
          reviewerId: req.user!.accountId,
          decisionAt: new Date(),
        },
      })
      await tx.employerTenant.update({
        where: { id: kyc.employerId },
        data: {
          verificationStatus:
            body.decision === 'Approved'
              ? 'Verified'
              : body.decision === 'Rejected'
                ? 'Rejected'
                : 'NeedMoreInfo',
          statusReason: body.reviewNote,
        },
      })
      return caseRow
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_KYC_DECISION',
      objectRef: kyc.id,
      outcome: body.decision,
      tenantId: kyc.employerId,
    })

    res.json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
})

router.get('/moderation/jobs', async (_req, res, next) => {
  try {
    // Tin mới chưa từng publish — duyệt 1 lần là đủ (job + revision #1)
    const pendingJobs = await prisma.jobPosting.findMany({
      where: { postingStatus: 'PendingReview' },
      include: {
        employer: true,
        revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'asc' },
    })

    // Revision = bản sửa của tin ĐÃ publish (không gồm revision #1 của tin PendingReview — tránh trùng)
    const pendingRevisions = await prisma.jobRevision.findMany({
      where: {
        revisionStatus: 'PendingReview',
        job: { postingStatus: 'Published' },
      },
      include: { job: { include: { employer: true, currentPublishedRevision: true } } },
      orderBy: { submittedAt: 'asc' },
    })
    res.json({ success: true, data: { pendingJobs, pendingRevisions } })
  } catch (err) {
    next(err)
  }
})

function serializeAdminJob(job: {
  id: string
  postingStatus: string
  featuredOnHome?: boolean
  firstPublishedAt: Date | null
  expiresAt: Date | null
  updatedAt: Date
  employer: { id: string; legalName: string; brandName: string | null }
  currentPublishedRevision: {
    id: string
    title: string
    description: string
    requirements: string
    benefits: string
    employmentType: string
    salaryMin: number | null
    salaryMax: number | null
    experienceLevel: string | null
    category: string | null
    city: string | null
  } | null
  revisions: Array<{
    id: string
    title: string
    description: string
    requirements: string
    benefits: string
    employmentType: string
    salaryMin: number | null
    salaryMax: number | null
    experienceLevel: string | null
    category: string | null
    city: string | null
  }>
}) {
  const rev = job.currentPublishedRevision ?? job.revisions[0] ?? null
  return {
    id: job.id,
    postingStatus: job.postingStatus,
    featuredOnHome: Boolean(job.featuredOnHome),
    firstPublishedAt: job.firstPublishedAt,
    expiresAt: job.expiresAt,
    updatedAt: job.updatedAt,
    title: rev?.title ?? 'Tin tuyển dụng',
    description: rev?.description ?? '',
    requirements: rev?.requirements ?? '',
    benefits: rev?.benefits ?? '',
    employmentType: rev?.employmentType ?? 'FullTime',
    salaryMin: rev?.salaryMin ?? null,
    salaryMax: rev?.salaryMax ?? null,
    experienceLevel: rev?.experienceLevel ?? null,
    category: rev?.category ?? null,
    city: rev?.city ?? null,
    revisionId: rev?.id ?? null,
    employer: job.employer,
  }
}

const jobInclude = {
  employer: { select: { id: true, legalName: true, brandName: true } },
  currentPublishedRevision: true,
  revisions: { orderBy: { revisionNumber: 'desc' as const }, take: 1 },
}

/** Danh sách tin — quản trị khu vực Việc làm nổi bật */
router.get('/jobs', async (_req, res, next) => {
  try {
    const rows = await prisma.jobPosting.findMany({
      include: jobInclude,
      orderBy: { updatedAt: 'desc' },
      take: 100,
    })
    res.json({
      success: true,
      data: rows.map((job) => serializeAdminJob(job)),
    })
  } catch (err) {
    next(err)
  }
})

router.get('/jobs/:jobId', async (req, res, next) => {
  try {
    const job = await prisma.jobPosting.findUnique({
      where: { id: req.params.jobId },
      include: jobInclude,
    })
    if (!job) throw notFound('Job not found')
    res.json({ success: true, data: serializeAdminJob(job) })
  } catch (err) {
    next(err)
  }
})

/** CMS tạo tin nổi bật (Published luôn — phục vụ trang chủ) */
router.post('/jobs', async (req, res, next) => {
  try {
    const body = jobContentSchema.parse(req.body)
    const employer = await resolveCmsEmployer()
    const status = body.postingStatus ?? 'Published'

    const job = await prisma.jobPosting.create({
      data: {
        employerId: employer.id,
        locationId: employer.locations[0]?.id,
        postingStatus: status === 'Published' ? 'Published' : status,
        featuredOnHome: body.featuredOnHome ?? status === 'Published',
        isFirstPostingForTenant: false,
        firstPublishedAt: status === 'Published' ? new Date() : null,
        expiresAt: status === 'Published' ? new Date(Date.now() + 30 * 86400000) : null,
      },
    })

    const revision = await prisma.jobRevision.create({
      data: {
        jobId: job.id,
        revisionNumber: 1,
        title: body.title,
        description: body.description,
        requirements: body.requirements ?? '',
        benefits: body.benefits ?? '',
        employmentType: body.employmentType ?? 'FullTime',
        salaryMin: body.salaryMin ?? null,
        salaryMax: body.salaryMax ?? null,
        experienceLevel: body.experienceLevel ?? null,
        category: body.category ?? null,
        city: body.city ?? null,
        revisionStatus: status === 'Published' ? 'Approved' : 'Draft',
        submittedAt: new Date(),
      },
    })

    const updated = await prisma.jobPosting.update({
      where: { id: job.id },
      data: {
        currentPublishedRevisionId: status === 'Published' ? revision.id : null,
      },
      include: jobInclude,
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_JOB_CREATE',
      objectRef: job.id,
      outcome: status,
      tenantId: employer.id,
      metadata: { title: body.title },
    })

    res.status(201).json({ success: true, data: serializeAdminJob(updated) })
  } catch (err) {
    next(err)
  }
})

/** PATCH schema — KHÔNG dùng .default() (Zod partial vẫn apply default → tưởng đổi nội dung) */
const jobPatchSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(8000).optional(),
  requirements: z.string().trim().max(4000).optional(),
  benefits: z.string().trim().max(4000).optional(),
  employmentType: z.string().trim().max(40).optional(),
  salaryMin: z.number().int().nonnegative().nullable().optional(),
  salaryMax: z.number().int().nonnegative().nullable().optional(),
  experienceLevel: z.string().trim().max(80).nullable().optional(),
  category: z.string().trim().max(120).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  postingStatus: z
    .enum(['Draft', 'PendingReview', 'Published', 'Paused', 'Closed', 'Expired', 'Rejected'])
    .optional(),
  featuredOnHome: z.boolean().optional(),
})

/** CMS sửa tin / đổi trạng thái hiển thị trang chủ (Ẩn = Paused) */
router.patch('/jobs/:jobId', async (req, res, next) => {
  try {
    const body = jobPatchSchema.parse(req.body)

    const job = await prisma.jobPosting.findUnique({
      where: { id: req.params.jobId },
      include: {
        currentPublishedRevision: true,
        revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 },
      },
    })
    if (!job) throw notFound('Job not found')

    const latestRevision = job.revisions[0]
    const base = job.currentPublishedRevision ?? latestRevision
    if (!base) throw badRequest('Tin chưa có nội dung revision')

    const nextStatus = body.postingStatus ?? job.postingStatus
    const contentKeys = [
      'title',
      'description',
      'requirements',
      'benefits',
      'employmentType',
      'salaryMin',
      'salaryMax',
      'experienceLevel',
      'category',
      'city',
    ] as const
    const hasContentChange = contentKeys.some((k) => body[k] !== undefined)

    // Chỉ đổi hiển thị nổi bật / trạng thái — không tạo revision thừa
    if (!hasContentChange && (body.postingStatus !== undefined || body.featuredOnHome !== undefined)) {
      const featuredOnHome =
        body.featuredOnHome !== undefined
          ? body.featuredOnHome
          : nextStatus === 'Published'
            ? true
            : false
      const shouldPublish = nextStatus === 'Published'
      const updated = await prisma.jobPosting.update({
        where: { id: job.id },
        data: {
          postingStatus: nextStatus,
          featuredOnHome: shouldPublish ? featuredOnHome : false,
          firstPublishedAt:
            shouldPublish && !job.firstPublishedAt ? new Date() : job.firstPublishedAt,
          expiresAt: shouldPublish ? ensureFreshExpiry(job.expiresAt) : job.expiresAt,
          currentPublishedRevisionId:
            shouldPublish && !job.currentPublishedRevisionId
              ? base.id
              : job.currentPublishedRevisionId,
        },
        include: jobInclude,
      })

      if (shouldPublish && base.revisionStatus !== 'Approved') {
        await prisma.jobRevision.update({
          where: { id: base.id },
          data: { revisionStatus: 'Approved' },
        })
      }

      await writeAudit({
        actorAccountId: req.user!.accountId,
        actionCode: 'CMS_JOB_VISIBILITY',
        objectRef: job.id,
        outcome: `${nextStatus}:featured=${featuredOnHome}`,
        tenantId: job.employerId,
        metadata: { title: base.title, featuredOnHome },
      })

      res.json({ success: true, data: serializeAdminJob(updated) })
      return
    }

    const nextRevisionNumber =
      Math.max(base.revisionNumber, latestRevision?.revisionNumber ?? 0) + 1

    const revision = await prisma.jobRevision.create({
      data: {
        jobId: job.id,
        revisionNumber: nextRevisionNumber,
        title: body.title ?? base.title,
        description: body.description ?? base.description,
        requirements: body.requirements ?? base.requirements,
        benefits: body.benefits ?? base.benefits,
        employmentType: body.employmentType ?? base.employmentType,
        salaryMin: body.salaryMin !== undefined ? body.salaryMin : base.salaryMin,
        salaryMax: body.salaryMax !== undefined ? body.salaryMax : base.salaryMax,
        experienceLevel:
          body.experienceLevel !== undefined ? body.experienceLevel : base.experienceLevel,
        category: body.category !== undefined ? body.category : base.category,
        city: body.city !== undefined ? body.city : base.city,
        revisionStatus: nextStatus === 'Published' ? 'Approved' : 'Draft',
        submittedAt: new Date(),
      },
    })

    const featuredOnHome =
      body.featuredOnHome !== undefined
        ? body.featuredOnHome
        : nextStatus === 'Published'
          ? true
          : false

    const shouldPublish = nextStatus === 'Published'
    const updated = await prisma.jobPosting.update({
      where: { id: job.id },
      data: {
        postingStatus: nextStatus,
        featuredOnHome: shouldPublish ? featuredOnHome : false,
        currentPublishedRevisionId: shouldPublish ? revision.id : job.currentPublishedRevisionId,
        firstPublishedAt:
          shouldPublish && !job.firstPublishedAt ? new Date() : job.firstPublishedAt,
        expiresAt: shouldPublish ? ensureFreshExpiry(job.expiresAt) : job.expiresAt,
      },
      include: jobInclude,
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_JOB_UPDATE',
      objectRef: job.id,
      outcome: nextStatus,
      tenantId: job.employerId,
      metadata: { title: revision.title, featuredOnHome },
    })

    res.json({ success: true, data: serializeAdminJob(updated) })
  } catch (err) {
    next(err)
  }
})

router.post('/moderation/jobs/:jobId/decision', async (req, res, next) => {
  try {
    const body = z
      .object({
        decision: z.enum(['Approved', 'Rejected']),
        note: z.string().optional(),
      })
      .parse(req.body)

    const job = await prisma.jobPosting.findUnique({
      where: { id: req.params.jobId },
      include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
    })
    if (!job) throw notFound('Job not found')

    const latest = job.revisions[0]
    if (!latest) throw notFound('Revision not found')

    const updated = await prisma.$transaction(async (tx) => {
      await tx.jobRevision.update({
        where: { id: latest.id },
        data: { revisionStatus: body.decision === 'Approved' ? 'Approved' : 'Rejected' },
      })
      await tx.jobRiskReview.create({
        data: {
          jobRevisionId: latest.id,
          riskResult: body.decision === 'Approved' ? 'Pass' : 'Flag',
          reviewerId: req.user!.accountId,
          reasonCodes: JSON.stringify(body.note ? [body.note] : []),
        },
      })

      if (body.decision === 'Approved') {
        return tx.jobPosting.update({
          where: { id: job.id },
          data: {
            postingStatus: 'Published',
            featuredOnHome: true,
            firstPublishedAt: job.firstPublishedAt ?? new Date(),
            expiresAt: job.expiresAt ?? new Date(Date.now() + 30 * 86400000),
            currentPublishedRevisionId: latest.id,
          },
          include: { currentPublishedRevision: true, employer: true },
        })
      }

      return tx.jobPosting.update({
        where: { id: job.id },
        data: { postingStatus: 'Rejected' },
        include: { currentPublishedRevision: true, employer: true },
      })
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_JOB_MODERATION',
      objectRef: job.id,
      outcome: body.decision,
      tenantId: job.employerId,
      metadata: { note: body.note },
    })

    res.json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
})

router.post('/moderation/revisions/:revisionId/decision', async (req, res, next) => {
  try {
    const body = z
      .object({
        decision: z.enum(['Approved', 'Rejected']),
        note: z.string().optional(),
      })
      .parse(req.body)

    const revision = await prisma.jobRevision.findUnique({
      where: { id: req.params.revisionId },
      include: { job: true },
    })
    if (!revision) throw notFound('Revision not found')

    const updated = await prisma.$transaction(async (tx) => {
      if (body.decision === 'Approved') {
        if (revision.job.currentPublishedRevisionId) {
          await tx.jobRevision.update({
            where: { id: revision.job.currentPublishedRevisionId },
            data: { revisionStatus: 'Superseded' },
          })
        }
        await tx.jobRevision.update({
          where: { id: revision.id },
          data: { revisionStatus: 'Approved' },
        })
        // Duyệt xong → Published + nổi bật trang chủ; vẫn nằm trong Xem tất cả
        return tx.jobPosting.update({
          where: { id: revision.jobId },
          data: {
            postingStatus: 'Published',
            featuredOnHome: true,
            currentPublishedRevisionId: revision.id,
            firstPublishedAt: revision.job.firstPublishedAt ?? new Date(),
            expiresAt:
              revision.job.expiresAt ?? new Date(Date.now() + 30 * 86400000),
          },
          include: { currentPublishedRevision: true },
        })
      }

      await tx.jobRevision.update({
        where: { id: revision.id },
        data: { revisionStatus: 'Rejected' },
      })
      return revision
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_REVISION_MODERATION',
      objectRef: revision.id,
      outcome: body.decision,
      tenantId: revision.job.employerId,
      metadata: { note: body.note },
    })

    res.json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
})

router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: { employer: true, plan: true, evidences: true },
      orderBy: { createdAt: 'desc' },
    })
    res.json({ success: true, data: orders })
  } catch (err) {
    next(err)
  }
})

router.post('/orders/:orderId/activate', async (req, res, next) => {
  try {
    const body = z.object({ note: z.string().optional() }).parse(req.body ?? {})
    const order = await prisma.order.findUnique({
      where: { id: req.params.orderId },
      include: { plan: true },
    })
    if (!order) throw notFound('Order not found')

    const result = await prisma.$transaction(async (tx) => {
      const activated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'Activated',
          activatedAt: new Date(),
          activatedBy: req.user!.accountId,
        },
      })

      const sub = await tx.subscription.create({
        data: {
          employerId: order.employerId,
          planId: order.planId,
          status: 'Active',
          startsAt: new Date(),
          expiresAt: new Date(Date.now() + order.plan.durationDays * 86400000),
          activatedBy: req.user!.accountId,
          sourceOrderId: order.id,
        },
      })

      await tx.entitlementLedger.createMany({
        data: [
          {
            employerId: order.employerId,
            subscriptionId: sub.id,
            entitlementType: 'job_post',
            delta: order.plan.jobPostQuota,
            balanceAfter: order.plan.jobPostQuota,
            correlationRef: order.id,
          },
          {
            employerId: order.employerId,
            subscriptionId: sub.id,
            entitlementType: 'cv_unlock',
            delta: order.plan.cvUnlockQuota,
            balanceAfter: order.plan.cvUnlockQuota,
            correlationRef: order.id,
          },
        ],
      })

      return { order: activated, subscription: sub, note: body.note }
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_ORDER_ACTIVATE',
      objectRef: order.id,
      outcome: 'Activated',
      tenantId: order.employerId,
      // Maker-checker SOP still OPEN (IR-020) — logged for audit trail
      metadata: { note: body.note },
    })

    res.json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
})

/** CMS — danh sách yêu cầu tư vấn từ form NTD */
router.get('/consult', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
    const rows = await prisma.consultLead.findMany({
      where: status && status !== 'Tất cả' ? { status } : undefined,
      include: {
        account: { select: { phone: true, accountType: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    })
    res.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        accountId: row.accountId,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        city: row.city,
        need: row.need,
        status: row.status,
        note: row.note,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        account: row.account,
      })),
    })
  } catch (err) {
    next(err)
  }
})

router.patch('/consult/:id', async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['New', 'Contacted', 'Closed']).optional(),
        note: z.string().trim().max(2000).nullable().optional(),
      })
      .parse(req.body)

    const existing = await prisma.consultLead.findUnique({ where: { id: req.params.id } })
    if (!existing) throw notFound('Consult lead not found')

    const row = await prisma.consultLead.update({
      where: { id: existing.id },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.note !== undefined ? { note: body.note } : {}),
      },
      include: {
        account: { select: { phone: true, accountType: true, email: true } },
      },
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CMS_CONSULT_UPDATE',
      objectRef: row.id,
      outcome: row.status,
      metadata: { note: row.note },
    })

    res.json({
      success: true,
      data: {
        id: row.id,
        accountId: row.accountId,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        city: row.city,
        need: row.need,
        status: row.status,
        note: row.note,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        account: row.account,
      },
    })
  } catch (err) {
    next(err)
  }
})

export default router
