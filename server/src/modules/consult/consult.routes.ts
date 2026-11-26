import { Router } from 'express'
import { z } from 'zod'
import { badRequest, tooManyRequests } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth } from '../../middleware/auth.js'

const router = Router()

const MAX_PER_DAY = 3
const WINDOW_MS = 24 * 60 * 60 * 1000

const bodySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(30),
  city: z.string().trim().min(2).max(80),
  need: z.string().trim().min(1).max(200),
})

function serialize(row: {
  id: string
  accountId: string
  fullName: string
  email: string
  phone: string
  city: string
  need: string
  status: string
  note: string | null
  createdAt: Date
  updatedAt: Date
  account?: { phone: string; accountType: string; email: string | null }
}) {
  return {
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
    account: row.account
      ? {
          phone: row.account.phone,
          accountType: row.account.accountType,
          email: row.account.email,
        }
      : undefined,
  }
}

/** NTD gửi form tư vấn — bắt buộc đăng nhập, tối đa 3 yêu cầu / tài khoản / 24h */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const body = bodySchema.parse(req.body)
    const accountId = req.user!.accountId
    const since = new Date(Date.now() - WINDOW_MS)

    const recentCount = await prisma.consultLead.count({
      where: { accountId, createdAt: { gte: since } },
    })
    if (recentCount >= MAX_PER_DAY) {
      throw tooManyRequests(
        `Mỗi tài khoản chỉ gửi tối đa ${MAX_PER_DAY} yêu cầu tư vấn trong 24 giờ. Vui lòng thử lại sau.`,
      )
    }

    const lead = await prisma.consultLead.create({
      data: {
        accountId,
        fullName: body.fullName,
        email: body.email,
        phone: body.phone,
        city: body.city,
        need: body.need,
        status: 'New',
      },
    })

    const cmsStaff = await prisma.identityAccount.findMany({
      where: { accountType: 'CmsStaff', accountStatus: 'Active' },
      select: { id: true },
      take: 20,
    })
    if (cmsStaff.length) {
      await prisma.notification.createMany({
        data: cmsStaff.map((s) => ({
          recipientId: s.id,
          channel: 'Tammi' as const,
          eventType: 'CONSULT_LEAD',
          title: 'New consult lead',
          body: `${body.fullName} — ${body.need} (${lead.id})`,
          deliveryStatus: 'Queued' as const,
        })),
      })
    }

    res.status(201).json({
      success: true,
      data: {
        ...serialize(lead),
        remainingToday: Math.max(0, MAX_PER_DAY - recentCount - 1),
        maxPerDay: MAX_PER_DAY,
      },
    })
  } catch (err) {
    next(err)
  }
})

/** Số lần còn lại trong ngày (để UI báo trước) */
router.get('/quota', requireAuth, async (req, res, next) => {
  try {
    const since = new Date(Date.now() - WINDOW_MS)
    const recentCount = await prisma.consultLead.count({
      where: { accountId: req.user!.accountId, createdAt: { gte: since } },
    })
    res.json({
      success: true,
      data: {
        used: recentCount,
        maxPerDay: MAX_PER_DAY,
        remainingToday: Math.max(0, MAX_PER_DAY - recentCount),
      },
    })
  } catch (err) {
    next(err)
  }
})

export default router
