/**
 * Thêm mẫu CV Pro vào DB hiện có — KHÔNG wipe dữ liệu.
 * Chạy: npx tsx scripts/upsert-pro-cvs.mts
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const proDefs = [
  { code: 'PRO-01', name: 'Executive Gold', tags: 'Pro,Chuyên nghiệp,Ấn tượng', color: '#C9A227', layout: 'pro-executive' },
  { code: 'PRO-02', name: 'Timeline Elite', tags: 'Pro,Hiện đại,Chuyên nghiệp', color: '#0EA5E9', layout: 'pro-timeline' },
  { code: 'PRO-03', name: 'Magazine Pro', tags: 'Pro,Ấn tượng,Hiện đại', color: '#E11D48', layout: 'pro-magazine' },
  { code: 'PRO-04', name: 'Noir Premium', tags: 'Pro,Ấn tượng', color: '#111827', layout: 'pro-noir' },
  { code: 'PRO-05', name: 'Dual Column Lux', tags: 'Pro,Chuyên nghiệp,ATS', color: '#7C3AED', layout: 'pro-dual' },
  { code: 'PRO-06', name: 'Serif Classic Pro', tags: 'Pro,Harvard,Chuyên nghiệp', color: '#92400E', layout: 'pro-serif' },
] as const

for (const tpl of proDefs) {
  await prisma.cVTemplate.upsert({
    where: { code: tpl.code },
    create: {
      code: tpl.code,
      templateName: tpl.name,
      templateVersion: '1.0',
      schemaRef: tpl.tags,
      assetRef: tpl.color,
      isActive: true,
      previewUrl: tpl.layout,
    },
    update: {
      templateName: tpl.name,
      schemaRef: tpl.tags,
      assetRef: tpl.color,
      isActive: true,
      previewUrl: tpl.layout,
    },
  })
  console.log('OK', tpl.code, tpl.name)
}

await prisma.$disconnect()
