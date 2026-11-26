/**
 * Seed thương hiệu nổi bật — KHÔNG wipe DB.
 * npx tsx scripts/seed-featured-brands.mts
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const logo = (name: string, bg: string) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=fff&bold=true`

const brands = [
  {
    name: 'CÔNG TY CỔ PHẦN TẬP ĐOÀN GOLDEN GATE',
    industry: 'Nhà hàng / Khách sạn',
    jobsCount: 21,
    logoUrl: logo('GG', 'C9A227'),
    coverUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    isFeatured: true,
    sortOrder: 1,
  },
  {
    name: 'NGÂN HÀNG TMCP VIỆT NAM THỊNH VƯỢNG (VPBANK)',
    industry: 'Ngân hàng',
    jobsCount: 45,
    logoUrl: logo('VP', '00A651'),
    coverUrl: 'https://images.unsplash.com/photo-1565514020176-b20d8e5706c0?w=800&q=80',
    isFeatured: true,
    sortOrder: 2,
  },
  {
    name: 'CÔNG TY CỔ PHẦN TẬP ĐOÀN TRƯỜNG HẢI',
    industry: 'Sản xuất',
    jobsCount: 32,
    logoUrl: logo('TH', '003366'),
    coverUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&q=80',
    isFeatured: false,
    sortOrder: 3,
  },
  {
    name: 'TẬP ĐOÀN CÔNG NGHIỆP - VIỄN THÔNG QUÂN ĐỘI',
    industry: 'Viễn thông',
    jobsCount: 58,
    logoUrl: logo('VT', 'EE0033'),
    coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
    isFeatured: true,
    sortOrder: 4,
  },
  {
    name: 'NOVALAND GROUP CORP',
    industry: 'Bất động sản',
    jobsCount: 12,
    logoUrl: logo('NL', '1B4F72'),
    coverUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80',
    isFeatured: true,
    sortOrder: 5,
  },
  {
    name: 'CÔNG TY TNHH BẢO HIỂM NHÂN THỌ AIA (VIỆT NAM)',
    industry: 'Bảo hiểm',
    jobsCount: 18,
    logoUrl: logo('AIA', 'D32F2F'),
    coverUrl: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80',
    isFeatured: false,
    sortOrder: 6,
  },
  {
    name: 'NGÂN HÀNG TMCP HÀNG HẢI VIỆT NAM',
    industry: 'Ngân hàng',
    jobsCount: 27,
    logoUrl: logo('MSB', 'E30613'),
    coverUrl: null as string | null,
    isFeatured: false,
    sortOrder: 7,
  },
  {
    name: 'CÔNG TY CỔ PHẦN HẠ TẦNG VIỄN THÔNG CMC',
    industry: 'IT - Phần mềm',
    jobsCount: 15,
    logoUrl: logo('CMC', '0066CC'),
    coverUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&q=80',
    isFeatured: true,
    sortOrder: 8,
  },
  {
    name: 'TẬP ĐOÀN NOVAON',
    industry: 'Marketing',
    jobsCount: 9,
    logoUrl: logo('NO', '6C3483'),
    coverUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&q=80',
    isFeatured: false,
    sortOrder: 9,
  },
  {
    name: 'NGÂN HÀNG THƯƠNG MẠI CỔ PHẦN Á CHÂU - ACB',
    industry: 'Ngân hàng',
    jobsCount: 33,
    logoUrl: logo('ACB', '003DA5'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 10,
  },
  {
    name: 'CÔNG TY CỔ PHẦN ĐẦU TƯ ĐỊA ỐC NOVA',
    industry: 'Bất động sản',
    jobsCount: 8,
    logoUrl: logo('NV', '1a5276'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 11,
  },
  {
    name: 'CÔNG TY CỔ PHẦN XÂY DỰNG SCG',
    industry: 'Xây dựng',
    jobsCount: 22,
    logoUrl: logo('SCG', 'e67e22'),
    coverUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&q=80',
    isFeatured: true,
    sortOrder: 12,
  },
  {
    name: 'CÔNG TY TNHH XÂY DỰNG NAM HUỲNH PHÁT',
    industry: 'Xây dựng',
    jobsCount: 14,
    logoUrl: logo('NH', '16a085'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 13,
  },
  {
    name: 'FPT SOFTWARE',
    industry: 'IT - Phần mềm',
    jobsCount: 86,
    logoUrl: logo('FPT', 'F37021'),
    coverUrl: null,
    isFeatured: true,
    sortOrder: 14,
  },
  {
    name: 'CÔNG TY TNHH DREAMTECH VIỆT NAM',
    industry: 'Sản xuất',
    jobsCount: 41,
    logoUrl: logo('DT', '3498db'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 15,
  },
  {
    name: 'CÔNG TY TNHH BẢO HIỂM HANWHALIFE VIỆT NAM',
    industry: 'Bảo hiểm',
    jobsCount: 11,
    logoUrl: logo('HL', 'c0392b'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 16,
  },
  {
    name: 'CÔNG TY CỔ PHẦN CLEVER GROUP',
    industry: 'Marketing',
    jobsCount: 16,
    logoUrl: logo('CG', '9b59b6'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 17,
  },
  {
    name: 'CÔNG TY CỔ PHẦN ĐỒNG TÂM',
    industry: 'Sản xuất',
    jobsCount: 19,
    logoUrl: logo('ĐT', '27ae60'),
    coverUrl: null,
    isFeatured: false,
    sortOrder: 18,
  },
] as const

for (const b of brands) {
  const existing = await prisma.featuredBrand.findFirst({ where: { name: b.name } })
  if (existing) {
    await prisma.featuredBrand.update({
      where: { id: existing.id },
      data: {
        industry: b.industry,
        jobsCount: b.jobsCount,
        logoUrl: b.logoUrl,
        coverUrl: b.coverUrl,
        isFeatured: b.isFeatured,
        isActive: true,
        sortOrder: b.sortOrder,
      },
    })
    console.log('UPD', b.name)
  } else {
    await prisma.featuredBrand.create({
      data: {
        name: b.name,
        industry: b.industry,
        jobsCount: b.jobsCount,
        logoUrl: b.logoUrl,
        coverUrl: b.coverUrl,
        isFeatured: b.isFeatured,
        isActive: true,
        sortOrder: b.sortOrder,
      },
    })
    console.log('OK', b.name)
  }
}

await prisma.$disconnect()
