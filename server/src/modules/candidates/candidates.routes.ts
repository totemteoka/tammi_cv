import { Router } from 'express'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { requireAccountType, requireAuth } from '../../middleware/auth.js'

const router = Router()

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const value = JSON.parse(raw)
    return Array.isArray(value) ? value.map(String).filter(Boolean) : []
  } catch {
    return []
  }
}

function ageFromDob(dob: Date | null | undefined): number | null {
  if (!dob) return null
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const m = now.getMonth() - dob.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1
  return age >= 0 && age < 120 ? age : null
}

type ProfileRow = {
  id: string
  accountId: string
  displayName: string | null
  headline: string | null
  dateOfBirth: Date | null
  gender: string | null
  currentCity: string | null
  preferredLocations: string
  preferredIndustries: string
  expectedSalaryMin: number | null
  expectedSalaryMax: number | null
  experienceYears: number | null
  profileUpdatedAt: Date
  createdAt: Date
  account?: { phone: string; email: string | null } | null
}

function serializeProfile(row: ProfileRow) {
  return {
    id: row.id,
    accountId: row.accountId,
    phone: row.account?.phone ?? null,
    email: row.account?.email ?? null,
    displayName: row.displayName,
    headline: row.headline,
    dateOfBirth: row.dateOfBirth ? row.dateOfBirth.toISOString().slice(0, 10) : null,
    age: ageFromDob(row.dateOfBirth),
    gender: row.gender,
    currentCity: row.currentCity,
    preferredLocations: parseJsonArray(row.preferredLocations),
    preferredIndustries: parseJsonArray(row.preferredIndustries),
    expectedSalaryMin: row.expectedSalaryMin,
    expectedSalaryMax: row.expectedSalaryMax,
    experienceYears: row.experienceYears,
    profileUpdatedAt: row.profileUpdatedAt,
    createdAt: row.createdAt,
  }
}

const profileBodySchema = z.object({
  displayName: z.string().trim().min(1).max(120).optional(),
  headline: z.string().trim().max(200).optional().nullable(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  gender: z.enum(['Nam', 'Nữ', 'Khác']).optional().nullable(),
  currentCity: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().optional().nullable().or(z.literal('')),
  preferredLocations: z.array(z.string().trim().min(1)).max(20).optional(),
  preferredIndustries: z.array(z.string().trim().min(1)).max(20).optional(),
  expectedSalaryMin: z.number().int().nonnegative().optional().nullable(),
  expectedSalaryMax: z.number().int().nonnegative().optional().nullable(),
  experienceYears: z.number().min(0).max(60).optional().nullable(),
})

function profileDataFromBody(body: z.infer<typeof profileBodySchema>) {
  return {
    ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
    ...(body.headline !== undefined ? { headline: body.headline } : {}),
    ...(body.dateOfBirth !== undefined
      ? { dateOfBirth: body.dateOfBirth ? new Date(`${body.dateOfBirth}T00:00:00.000Z`) : null }
      : {}),
    ...(body.gender !== undefined ? { gender: body.gender } : {}),
    ...(body.currentCity !== undefined ? { currentCity: body.currentCity } : {}),
    ...(body.preferredLocations !== undefined
      ? { preferredLocations: JSON.stringify(body.preferredLocations) }
      : {}),
    ...(body.preferredIndustries !== undefined
      ? { preferredIndustries: JSON.stringify(body.preferredIndustries) }
      : {}),
    ...(body.expectedSalaryMin !== undefined ? { expectedSalaryMin: body.expectedSalaryMin } : {}),
    ...(body.expectedSalaryMax !== undefined ? { expectedSalaryMax: body.expectedSalaryMax } : {}),
    ...(body.experienceYears !== undefined ? { experienceYears: body.experienceYears } : {}),
    profileUpdatedAt: new Date(),
  }
}

const includeAccount = {
  account: { select: { phone: true, email: true } },
} as const

router.get('/me', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    let profile = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
      include: includeAccount,
    })

    if (!profile) {
      profile = await prisma.candidateProfile.create({
        data: {
          accountId: req.user!.accountId,
          displayName: `Ứng viên ${req.user!.phone.slice(-4)}`,
        },
        include: includeAccount,
      })
    }

    res.json({ success: true, data: serializeProfile(profile) })
  } catch (err) {
    next(err)
  }
})

router.put('/me', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const body = profileBodySchema.parse(req.body)
    const existing = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })

    const data = profileDataFromBody(body)

    if (body.email !== undefined) {
      await prisma.identityAccount.update({
        where: { id: req.user!.accountId },
        data: { email: body.email ? body.email : null },
      })
    }

    const profile = existing
      ? await prisma.candidateProfile.update({
          where: { id: existing.id },
          data,
          include: includeAccount,
        })
      : await prisma.candidateProfile.create({
          data: {
            accountId: req.user!.accountId,
            displayName: body.displayName ?? `Ứng viên ${req.user!.phone.slice(-4)}`,
            headline: body.headline ?? null,
            dateOfBirth: body.dateOfBirth ? new Date(`${body.dateOfBirth}T00:00:00.000Z`) : null,
            gender: body.gender ?? null,
            currentCity: body.currentCity ?? null,
            preferredLocations: JSON.stringify(body.preferredLocations ?? []),
            preferredIndustries: JSON.stringify(body.preferredIndustries ?? []),
            expectedSalaryMin: body.expectedSalaryMin ?? null,
            expectedSalaryMax: body.expectedSalaryMax ?? null,
            experienceYears: body.experienceYears ?? null,
            profileUpdatedAt: new Date(),
          },
          include: includeAccount,
        })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: existing ? 'CANDIDATE_PROFILE_UPDATE' : 'CANDIDATE_PROFILE_CREATE',
      objectRef: profile.id,
      outcome: 'success',
    })

    res.json({ success: true, data: serializeProfile(profile) })
  } catch (err) {
    next(err)
  }
})

router.patch('/me', requireAuth, requireAccountType('Candidate'), async (req, res, next) => {
  try {
    const body = profileBodySchema.parse(req.body)
    const existing = await prisma.candidateProfile.findUnique({
      where: { accountId: req.user!.accountId },
    })
    if (!existing) throw notFound('Profile not found — call PUT /api/candidates/me to create')

    if (body.email !== undefined) {
      await prisma.identityAccount.update({
        where: { id: req.user!.accountId },
        data: { email: body.email ? body.email : null },
      })
    }

    const profile = await prisma.candidateProfile.update({
      where: { id: existing.id },
      data: profileDataFromBody(body),
      include: includeAccount,
    })

    await writeAudit({
      actorAccountId: req.user!.accountId,
      actionCode: 'CANDIDATE_PROFILE_UPDATE',
      objectRef: profile.id,
      outcome: 'success',
    })

    res.json({ success: true, data: serializeProfile(profile) })
  } catch (err) {
    next(err)
  }
})

export default router
