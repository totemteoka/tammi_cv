import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { writeAudit } from '../../lib/audit.js'
import { badRequest, conflict, unauthorized } from '../../lib/errors.js'
import { normalizePhone } from '../../lib/phone.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth, signToken } from '../../middleware/auth.js'

const router = Router()

const OTP_TTL_MS = 10 * 60 * 1000

const phoneSchema = z
  .string()
  .min(9)
  .max(20)
  .transform((value) => normalizePhone(value))
  .refine((value) => /^\+84\d{9,10}$/.test(value), 'Phone must be a valid VN E.164 number')

router.post('/otp/request', async (req, res, next) => {
  try {
    const body = z
      .object({
        phone: phoneSchema,
        accountType: z.enum(['Candidate', 'Employer']),
      })
      .parse(req.body)

    // No SMS gateway yet → always OTP_DEV_CODE (default 123456).
    // Set OTP_RANDOM=1 later when real SMS is wired.
    const useRandom = process.env.OTP_RANDOM === '1' || process.env.OTP_RANDOM === 'true'
    const code = useRandom
      ? String(Math.floor(100000 + Math.random() * 900000))
      : String(env.OTP_DEV_CODE || '123456').trim()
    const codeHash = await bcrypt.hash(code, 8)
    const expiresAt = new Date(Date.now() + OTP_TTL_MS)

    // Invalidate older unused challenges for this phone
    await prisma.otpChallenge.updateMany({
      where: { phone: body.phone, consumed: false },
      data: { consumed: true },
    })

    await prisma.otpChallenge.create({
      data: {
        phone: body.phone,
        codeHash,
        expiresAt,
      },
    })

    const existing = await prisma.identityAccount.findUnique({
      where: { phone: body.phone },
      select: { accountType: true },
    })

    console.log(`[otp] ${body.phone} code=${code} random=${useRandom}`)

    res.json({
      success: true,
      data: {
        phone: body.phone,
        accountType: body.accountType,
        existingAccountType: existing?.accountType ?? null,
        expiresInSec: Math.floor(OTP_TTL_MS / 1000),
        // Demo: show code in API response until SMS exists
        ...(!useRandom ? { devCode: code } : {}),
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/otp/verify', async (req, res, next) => {
  try {
    const body = z
      .object({
        phone: phoneSchema,
        code: z.string().min(4).max(8),
        accountType: z.enum(['Candidate', 'Employer']),
        displayName: z.string().min(1).max(120).optional(),
        /** login = reuse existing account type; register = enforce W2-01 */
        intent: z.enum(['login', 'register']).default('login'),
      })
      .parse(req.body)

    const latest = await prisma.otpChallenge.findFirst({
      where: { phone: body.phone },
      orderBy: { createdAt: 'desc' },
    })
    if (!latest) {
      throw unauthorized('Chưa có mã OTP — bấm Tiếp tục / Gửi lại OTP trước')
    }
    if (latest.consumed) {
      throw unauthorized('OTP đã dùng — vui lòng gửi lại mã mới')
    }
    if (latest.expiresAt.getTime() <= Date.now()) {
      throw unauthorized('OTP đã hết hạn — vui lòng gửi lại mã')
    }

    const ok = await bcrypt.compare(body.code, latest.codeHash)
    if (!ok) throw unauthorized('Mã OTP không đúng')

    const consumed = await prisma.otpChallenge.updateMany({
      where: { id: latest.id, consumed: false },
      data: { consumed: true },
    })
    if (consumed.count === 0) {
      throw unauthorized('OTP đã dùng — vui lòng gửi lại mã mới')
    }

    let account = await prisma.identityAccount.findUnique({ where: { phone: body.phone } })

    if (account && (account.accountStatus === 'Locked' || account.accountStatus === 'Suspended')) {
      throw unauthorized(
        account.accountStatus === 'Locked'
          ? 'Tài khoản đã bị khoá. Liên hệ hỗ trợ Tammi Jobs.'
          : 'Tài khoản đang bị tạm khoá / đình chỉ. Liên hệ hỗ trợ Tammi Jobs.',
      )
    }

    // W2-01: one phone → one account type. Login always follows the existing type.
    if (account && account.accountType !== body.accountType) {
      if (body.intent === 'register') {
        const label = account.accountType === 'Candidate' ? 'Ứng viên' : 'Nhà tuyển dụng'
        throw conflict(
          `Số này đã đăng ký ${label} (W2-01). Hãy đăng nhập đúng loại tài khoản, hoặc dùng SĐT khác.`,
        )
      }
      // login: ignore mismatched toggle — authenticate as the registered type
    }

    if (!account) {
      account = await prisma.identityAccount.create({
        data: {
          phone: body.phone,
          accountType: body.accountType,
          authMethods: 'otp',
          lastLoginAt: new Date(),
          ...(body.accountType === 'Candidate'
            ? {
                candidateProfile: {
                  create: {
                    displayName: body.displayName ?? `Ứng viên ${body.phone.slice(-4)}`,
                  },
                },
              }
            : {}),
        },
      })
    } else {
      account = await prisma.identityAccount.update({
        where: { id: account.id },
        data: { lastLoginAt: new Date() },
      })
      if (account.accountType === 'Candidate') {
        await prisma.candidateProfile.upsert({
          where: { accountId: account.id },
          create: {
            accountId: account.id,
            displayName: body.displayName ?? `Ứng viên ${body.phone.slice(-4)}`,
          },
          update: {},
        })
      }
    }

    const token = signToken({
      accountId: account.id,
      accountType: account.accountType,
      phone: account.phone,
    })

    await writeAudit({
      actorAccountId: account.id,
      actionCode: 'AUTH_OTP_LOGIN',
      objectRef: account.id,
      outcome: 'success',
      metadata: { accountType: account.accountType },
    })

    const memberships =
      account.accountType === 'Employer'
        ? await prisma.employerMembership.findMany({
            where: { employerAccountId: account.id, membershipStatus: 'Active' },
            include: { employer: true },
          })
        : []

    res.json({
      success: true,
      data: {
        token,
        account: {
          id: account.id,
          accountType: account.accountType,
          phone: account.phone,
          email: account.email,
        },
        memberships: memberships.map((m) => ({
          employerId: m.employerId,
          role: m.role,
          brandName: m.employer.brandName ?? m.employer.legalName,
          verificationStatus: m.employer.verificationStatus,
        })),
      },
    })
  } catch (err) {
    next(err)
  }
})

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const account = await prisma.identityAccount.findUnique({
      where: { id: req.user!.accountId },
      include: {
        candidateProfile: true,
        employerMemberships: {
          where: { membershipStatus: 'Active' },
          include: {
            employer: {
              select: { id: true, legalName: true, brandName: true, verificationStatus: true },
            },
          },
        },
      },
    })
    if (!account) throw unauthorized()
    res.json({ success: true, data: account })
  } catch (err) {
    next(err)
  }
})

router.post('/cms/login', async (req, res, next) => {
  try {
    const body = z
      .object({
        phone: phoneSchema,
        password: z.string().min(6),
      })
      .parse(req.body)

    const account = await prisma.identityAccount.findUnique({ where: { phone: body.phone } })
    if (!account || account.accountType !== 'CmsStaff' || !account.passwordHash) {
      throw unauthorized('Invalid CMS credentials')
    }
    if (account.accountStatus === 'Locked' || account.accountStatus === 'Suspended') {
      throw unauthorized('Tài khoản CMS đã bị khoá / đình chỉ')
    }
    const ok = await bcrypt.compare(body.password, account.passwordHash)
    if (!ok) throw unauthorized('Invalid CMS credentials')

    const token = signToken({
      accountId: account.id,
      accountType: account.accountType,
      phone: account.phone,
    })

    res.json({
      success: true,
      data: {
        token,
        account: { id: account.id, accountType: account.accountType, phone: account.phone },
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/register-employer', requireAuth, async (req, res, next) => {
  try {
    if (req.user!.accountType !== 'Employer') {
      throw badRequest('Only Employer accounts can create a tenant')
    }

    const body = z
      .object({
        legalName: z.string().min(2),
        brandName: z.string().optional(),
        taxCode: z.string().optional(),
        representative: z.string().optional(),
        locationLabel: z.string().default('Trụ sở chính'),
        address: z.string().optional(),
        provinceCode: z.string().optional(),
      })
      .parse(req.body)

    const existing = await prisma.employerMembership.findFirst({
      where: { employerAccountId: req.user!.accountId, membershipStatus: 'Active' },
    })
    if (existing) throw conflict('Account already belongs to an employer tenant')

    const freePlan = await prisma.packagePlan.findFirst({ where: { isFree: true } })

    const isProd = env.NODE_ENV === 'production'
    const employer = await prisma.$transaction(async (tx) => {
      const tenant = await tx.employerTenant.create({
        data: {
          legalName: body.legalName,
          brandName: body.brandName ?? body.legalName,
          taxCode: body.taxCode,
          representative: body.representative,
          // Dev/demo: auto-verify để đăng tin đầu không bị chặn W2-04
          verificationStatus: isProd ? 'Unverified' : 'Verified',
          locations: {
            create: {
              label: body.locationLabel,
              address: body.address,
              provinceCode: body.provinceCode,
            },
          },
          memberships: {
            create: {
              employerAccountId: req.user!.accountId,
              role: 'Owner',
              membershipStatus: 'Active',
            },
          },
          kycCases: {
            create: {
              documentRefs: JSON.stringify(
                body.taxCode ? [`mst:${body.taxCode}`] : ['register-employer'],
              ),
              reviewStatus: isProd ? 'Submitted' : 'Approved',
              reviewNote: isProd ? 'Chờ CMS duyệt KYC' : 'Auto-approved (dev)',
              decisionAt: isProd ? null : new Date(),
            },
          },
        },
        include: { locations: true, memberships: true, kycCases: true },
      })

      if (freePlan) {
        const sub = await tx.subscription.create({
          data: {
            employerId: tenant.id,
            planId: freePlan.id,
            status: 'Active',
            startsAt: new Date(),
            expiresAt: new Date(Date.now() + freePlan.durationDays * 86400000),
          },
        })
        await tx.entitlementLedger.createMany({
          data: [
            {
              employerId: tenant.id,
              subscriptionId: sub.id,
              entitlementType: 'job_post',
              delta: freePlan.jobPostQuota,
              balanceAfter: freePlan.jobPostQuota,
              correlationRef: 'free-plan-grant',
            },
            {
              employerId: tenant.id,
              subscriptionId: sub.id,
              entitlementType: 'cv_unlock',
              delta: freePlan.cvUnlockQuota,
              balanceAfter: freePlan.cvUnlockQuota,
              correlationRef: 'free-plan-grant',
            },
          ],
        })
      }

      return tenant
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'EMPLOYER_REGISTER',
      objectRef: employer.id,
      outcome: 'success',
      tenantId: employer.id,
    })

    res.status(201).json({ success: true, data: employer })
  } catch (err) {
    next(err)
  }
})

export default router
