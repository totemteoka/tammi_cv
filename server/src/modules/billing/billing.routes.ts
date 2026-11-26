import { Router } from 'express'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { badRequest, notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import {
  requireAccountType,
  requireAuth,
  requireEmployerContext,
} from '../../middleware/auth.js'

const router = Router()

router.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.packagePlan.findMany({ orderBy: { priceAmount: 'asc' } })
    res.json({
      success: true,
      data: plans.map((p) => ({
        ...p,
        // Prices/quotas remain TBD commercially (IR-019) — seeded demo values only
        commercialStatus: 'TBD_DEMO',
      })),
    })
  } catch (err) {
    next(err)
  }
})

router.post(
  '/orders',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z.object({ planId: z.string() }).parse(req.body)
      const plan = await prisma.packagePlan.findUnique({ where: { id: body.planId } })
      if (!plan) throw notFound('Plan not found')
      if (plan.isFree) throw badRequest('Free plan is auto-granted; no order needed')

      const order = await prisma.order.create({
        data: {
          employerId: req.employerId!,
          planId: plan.id,
          amount: plan.priceAmount,
          status: 'AwaitingTransfer',
        },
        include: { plan: true },
      })

      // Creating order does NOT activate package (Billing rule)
      await writeAudit({
        actorAccountId: req.user!.accountId,
        actionCode: 'BILLING_ORDER_CREATE',
        objectRef: order.id,
        outcome: 'AwaitingTransfer',
        tenantId: req.employerId,
      })

      res.status(201).json({ success: true, data: order })
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/orders/:orderId/evidence',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          uploadRef: z.string().optional(),
          bankReference: z.string().optional(),
        })
        .parse(req.body)

      const order = await prisma.order.findFirst({
        where: { id: String(req.params.orderId), employerId: req.employerId! },
      })
      if (!order) throw notFound('Order not found')

      const evidence = await prisma.$transaction(async (tx) => {
        const row = await tx.transferEvidence.create({
          data: {
            orderId: order.id,
            uploadRef: body.uploadRef,
            bankReference: body.bankReference,
            verificationStatus: 'Pending',
          },
        })
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'EvidenceUploaded' },
        })
        return row
      })

      // Uploading evidence does NOT auto-activate (W2-21)
      res.status(201).json({ success: true, data: evidence })
    } catch (err) {
      next(err)
    }
  },
)

router.get(
  '/me/subscriptions',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const [subs, ledger] = await Promise.all([
        prisma.subscription.findMany({
          where: { employerId: req.employerId! },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.entitlementLedger.findMany({
          where: { employerId: req.employerId! },
          orderBy: { eventAt: 'desc' },
          take: 50,
        }),
      ])
      res.json({ success: true, data: { subscriptions: subs, ledger } })
    } catch (err) {
      next(err)
    }
  },
)

export default router
