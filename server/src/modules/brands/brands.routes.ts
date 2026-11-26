import { Router } from 'express'
import { z } from 'zod'
import { notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { requireAccountType, requireAuth } from '../../middleware/auth.js'

const router = Router()

const INDUSTRY_ORDER = [
  'Ngân hàng',
  'Bất động sản',
  'Xây dựng',
  'IT - Phần mềm',
  'Sản xuất',
  'Bảo hiểm',
  'Marketing',
  'Viễn thông',
  'Nhà hàng / Khách sạn',
]

function serialize(row: {
  id: string
  name: string
  industry: string
  jobsCount: number
  logoUrl: string
  coverUrl: string | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  updatedAt: Date
  createdAt: Date
}) {
  return {
    id: row.id,
    name: row.name,
    industry: row.industry,
    jobsCount: row.jobsCount,
    logoUrl: row.logoUrl,
    coverUrl: row.coverUrl,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
  }
}

const bodySchema = z.object({
  name: z.string().trim().min(2).max(200),
  industry: z.string().trim().min(2).max(120),
  jobsCount: z.number().int().nonnegative().optional().default(0),
  logoUrl: z.string().trim().url().max(500),
  coverUrl: z.string().trim().url().max(500).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
})

/** Public — trang chủ Thương hiệu nổi bật */
router.get('/', async (req, res, next) => {
  try {
    const industry = typeof req.query.industry === 'string' ? req.query.industry.trim() : ''
    const where = {
      isActive: true,
      ...(industry && industry !== 'Tất cả' ? { industry } : {}),
    }
    const [rows, industriesRaw] = await Promise.all([
      prisma.featuredBrand.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
        take: 60,
      }),
      prisma.featuredBrand.findMany({
        where: { isActive: true },
        select: { industry: true },
        distinct: ['industry'],
      }),
    ])

    const fromDb = industriesRaw.map((r) => r.industry)
    const industries = [
      'Tất cả',
      ...INDUSTRY_ORDER.filter((i) => fromDb.includes(i)),
      ...fromDb.filter((i) => !INDUSTRY_ORDER.includes(i)).sort(),
    ]

    res.json({
      success: true,
      data: {
        industries,
        items: rows.map(serialize),
      },
    })
  } catch (err) {
    next(err)
  }
})

/** Admin list (kể cả ẩn) */
router.get('/admin', requireAuth, requireAccountType('CmsStaff'), async (_req, res, next) => {
  try {
    const rows = await prisma.featuredBrand.findMany({
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      take: 200,
    })
    const industries = Array.from(new Set(rows.map((r) => r.industry))).sort()
    res.json({
      success: true,
      data: { industries, items: rows.map(serialize) },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/admin', requireAuth, requireAccountType('CmsStaff'), async (req, res, next) => {
  try {
    const body = bodySchema.parse(req.body)
    if (body.isFeatured) {
      await prisma.featuredBrand.updateMany({
        where: { industry: body.industry, isFeatured: true },
        data: { isFeatured: false },
      })
    }
    const row = await prisma.featuredBrand.create({
      data: {
        name: body.name,
        industry: body.industry,
        jobsCount: body.jobsCount ?? 0,
        logoUrl: body.logoUrl,
        coverUrl: body.coverUrl ?? null,
        isFeatured: body.isFeatured ?? false,
        isActive: body.isActive ?? true,
        sortOrder: body.sortOrder ?? 0,
      },
    })
    res.status(201).json({ success: true, data: serialize(row) })
  } catch (err) {
    next(err)
  }
})

router.patch('/admin/:id', requireAuth, requireAccountType('CmsStaff'), async (req, res, next) => {
  try {
    const body = bodySchema.partial().parse(req.body)
    const existing = await prisma.featuredBrand.findUnique({ where: { id: String(req.params.id) } })
    if (!existing) throw notFound('Brand not found')

    const industry = body.industry ?? existing.industry
    if (body.isFeatured === true) {
      await prisma.featuredBrand.updateMany({
        where: { industry, isFeatured: true, NOT: { id: existing.id } },
        data: { isFeatured: false },
      })
    }

    const row = await prisma.featuredBrand.update({
      where: { id: existing.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.industry !== undefined ? { industry: body.industry } : {}),
        ...(body.jobsCount !== undefined ? { jobsCount: body.jobsCount } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
        ...(body.coverUrl !== undefined ? { coverUrl: body.coverUrl } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
    })
    res.json({ success: true, data: serialize(row) })
  } catch (err) {
    next(err)
  }
})

router.delete('/admin/:id', requireAuth, requireAccountType('CmsStaff'), async (req, res, next) => {
  try {
    const existing = await prisma.featuredBrand.findUnique({ where: { id: String(req.params.id) } })
    if (!existing) throw notFound('Brand not found')
    await prisma.featuredBrand.delete({ where: { id: existing.id } })
    res.json({ success: true, data: { removed: true } })
  } catch (err) {
    next(err)
  }
})

/** Public — chi tiết một thương hiệu */
router.get('/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id)
    const row = await prisma.featuredBrand.findFirst({
      where: { id, isActive: true },
    })
    if (!row) throw notFound('Brand not found')

    const related = await prisma.featuredBrand.findMany({
      where: {
        isActive: true,
        industry: row.industry,
        NOT: { id: row.id },
      },
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
      take: 6,
    })

    res.json({
      success: true,
      data: {
        ...serialize(row),
        related: related.map(serialize),
      },
    })
  } catch (err) {
    next(err)
  }
})

export default router
