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

router.get(
  '/me',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const employer = await prisma.employerTenant.findUnique({
        where: { id: req.employerId! },
        include: {
          locations: true,
          memberships: {
            include: { account: { select: { id: true, phone: true, email: true } } },
          },
          kycCases: { orderBy: { createdAt: 'desc' }, take: 5 },
          subscriptions: { include: { plan: true }, orderBy: { createdAt: 'desc' }, take: 3 },
        },
      })
      if (!employer) throw notFound('Employer not found')
      res.json({
        success: true,
        data: { ...employer, membershipRole: req.membershipRole },
      })
    } catch (err) {
      next(err)
    }
  },
)

router.patch(
  '/me',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      if (!['Owner', 'Admin'].includes(req.membershipRole ?? '')) {
        throw badRequest('Only Owner/Admin can update company profile')
      }
      const body = z
        .object({
          legalName: z.string().trim().min(1).max(200).optional(),
          brandName: z.string().trim().max(200).optional().nullable(),
          description: z.string().trim().max(4000).optional().nullable(),
          representative: z.string().trim().max(120).optional().nullable(),
          taxCode: z.string().trim().max(32).optional().nullable(),
          logoUrl: z.string().url().optional().nullable(),
        })
        .parse(req.body)

      const employer = await prisma.employerTenant.update({
        where: { id: req.employerId! },
        data: body,
      })
      res.json({ success: true, data: employer })
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/me/kyc',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          documentRefs: z.array(z.string()).min(1),
          legalName: z.string().optional(),
          taxCode: z.string().optional(),
          representative: z.string().optional(),
        })
        .parse(req.body)

      const result = await prisma.$transaction(async (tx) => {
        if (body.legalName || body.taxCode || body.representative) {
          await tx.employerTenant.update({
            where: { id: req.employerId! },
            data: {
              legalName: body.legalName,
              taxCode: body.taxCode,
              representative: body.representative,
              verificationStatus: 'Pending',
            },
          })
        } else {
          await tx.employerTenant.update({
            where: { id: req.employerId! },
            data: { verificationStatus: 'Pending' },
          })
        }

        return tx.employerKYC.create({
          data: {
            employerId: req.employerId!,
            documentRefs: JSON.stringify(body.documentRefs),
            reviewStatus: 'Submitted',
          },
        })
      })

      await writeAudit({
        actorAccountId: req.user!.accountId,
        actionCode: 'EMPLOYER_KYC_SUBMIT',
        objectRef: result.id,
        outcome: 'Submitted',
        tenantId: req.employerId,
      })

      res.status(201).json({ success: true, data: result })
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/me/locations',
  requireAuth,
  requireAccountType('Employer'),
  requireEmployerContext,
  async (req, res, next) => {
    try {
      const body = z
        .object({
          label: z.string().min(1),
          address: z.string().optional(),
          provinceCode: z.string().optional(),
        })
        .parse(req.body)

      const location = await prisma.employerLocation.create({
        data: {
          employerId: req.employerId!,
          label: body.label,
          address: body.address,
          provinceCode: body.provinceCode,
        },
      })
      res.status(201).json({ success: true, data: location })
    } catch (err) {
      next(err)
    }
  },
)

export default router
