/**
 * Thêm tin Việc làm nổi bật (Published) — KHÔNG wipe DB.
 * npx tsx scripts/seed-featured-jobs.mts
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const jobs = [
  {
    title: 'Nhân viên Marketing Online',
    description: 'Chạy quảng cáo, content mạng xã hội, tối ưu chuyển đổi cho sản phẩm HR Tech.',
    requirements: '1 năm digital marketing; biết Facebook/Google Ads',
    benefits: 'Thưởng KPI, hybrid 2 ngày/tuần',
    salaryMin: 12_000_000,
    salaryMax: 18_000_000,
    experienceLevel: '1-3 năm',
    category: 'Marketing / PR / Quảng cáo',
    city: 'Hà Nội',
  },
  {
    title: 'Backend Engineer (Node.js)',
    description: 'Xây API Jobs/CMS, tích hợp thanh toán và hệ thống moderation.',
    requirements: 'Node.js/TypeScript; SQL; hiểu REST',
    benefits: 'Laptop Mac, bảo hiểm full',
    salaryMin: 25_000_000,
    salaryMax: 40_000_000,
    experienceLevel: '3-5 năm',
    category: 'IT / Phần mềm',
    city: 'Hà Nội',
  },
  {
    title: 'Chuyên viên Nhân sự (Talent Acquisition)',
    description: 'Tuyển dụng IT/Sales, xây dựng talent pipeline và employer branding.',
    requirements: '2 năm TA; giao tiếp tốt',
    benefits: 'Thưởng theo headcount',
    salaryMin: 15_000_000,
    salaryMax: 22_000_000,
    experienceLevel: '1-3 năm',
    category: 'Nhân sự',
    city: 'TP. Hồ Chí Minh',
  },
  {
    title: 'Kế toán tổng hợp',
    description: 'Hạch toán doanh thu/chi phí, đối soát billing gói Pro.',
    requirements: 'Tốt nghiệp kế toán; biết MISA/Fast',
    benefits: 'Tháng 13, BHXH đầy đủ',
    salaryMin: 10_000_000,
    salaryMax: 15_000_000,
    experienceLevel: '1-3 năm',
    category: 'Kế toán / Kiểm toán',
    city: 'Đà Nẵng',
  },
  {
    title: 'Product Designer (UI/UX)',
    description: 'Thiết kế trải nghiệm Candidate/Employer web theo guideline TopCV-like.',
    requirements: 'Figma; portfolio web product',
    benefits: 'Remote 1 ngày/tuần',
    salaryMin: 20_000_000,
    salaryMax: 32_000_000,
    experienceLevel: '2-4 năm',
    category: 'Thiết kế / UI-UX',
    city: 'Hà Nội',
  },
  {
    title: 'Nhân viên CSKH Nhà tuyển dụng',
    description: 'Hỗ trợ NTD đăng tin, theo dõi hiệu quả chiến dịch tuyển dụng.',
    requirements: 'Giao tiếp tốt; Excel cơ bản',
    benefits: 'Ca linh hoạt',
    salaryMin: 9_000_000,
    salaryMax: 14_000_000,
    experienceLevel: 'Dưới 1 năm',
    category: 'Tư vấn',
    city: 'TP. Hồ Chí Minh',
  },
] as const

const employer = await prisma.employerTenant.findFirst({
  where: { verificationStatus: 'Verified' },
  include: { locations: true },
  orderBy: { createdAt: 'asc' },
})

if (!employer) {
  console.error('No verified employer — run full seed first')
  process.exit(1)
}

for (const item of jobs) {
  const existing = await prisma.jobRevision.findFirst({
    where: { title: item.title, revisionStatus: 'Approved' },
  })
  if (existing) {
    console.log('SKIP', item.title)
    continue
  }

  const location =
    employer.locations.find((l) => l.label?.includes(item.city.slice(0, 5))) ?? employer.locations[0]

  const job = await prisma.jobPosting.create({
    data: {
      employerId: employer.id,
      locationId: location?.id,
      postingStatus: 'Published',
      isFirstPostingForTenant: false,
      firstPublishedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
  })

  const rev = await prisma.jobRevision.create({
    data: {
      jobId: job.id,
      revisionNumber: 1,
      title: item.title,
      description: item.description,
      requirements: item.requirements,
      benefits: item.benefits,
      employmentType: 'FullTime',
      salaryMin: item.salaryMin,
      salaryMax: item.salaryMax,
      experienceLevel: item.experienceLevel,
      category: item.category,
      city: item.city,
      revisionStatus: 'Approved',
      submittedAt: new Date(),
    },
  })

  await prisma.jobPosting.update({
    where: { id: job.id },
    data: { currentPublishedRevisionId: rev.id },
  })

  console.log('OK', item.title)
}

await prisma.$disconnect()
