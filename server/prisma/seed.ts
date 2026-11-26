import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Tammi Jobs MVP demo data...')

  await prisma.jobsAnalyticsEvent.deleteMany()
  await prisma.auditEvent.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.transferEvidence.deleteMany()
  await prisma.order.deleteMany()
  await prisma.entitlementLedger.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.interviewInvitee.deleteMany()
  await prisma.interview.deleteMany()
  await prisma.applicationScreeningAnswer.deleteMany()
  await prisma.applicationStatusHistory.deleteMany()
  await prisma.application.deleteMany()
  await prisma.cVSnapshot.deleteMany()
  await prisma.savedJob.deleteMany()
  await prisma.cVDocument.deleteMany()
  await prisma.consentRecord.deleteMany()
  await prisma.candidateInvitation.deleteMany()
  await prisma.candidateContactAccess.deleteMany()
  await prisma.jobRiskReview.deleteMany()
  // Break JobPosting ↔ JobRevision circular FK before delete
  await prisma.$executeRawUnsafe(`UPDATE JobPosting SET currentPublishedRevisionId = NULL`)
  await prisma.jobRevision.deleteMany()
  await prisma.jobPosting.deleteMany()
  await prisma.pipelineStatus.deleteMany()
  await prisma.employerKYC.deleteMany()
  await prisma.employerMembership.deleteMany()
  await prisma.employerLocation.deleteMany()
  await prisma.employerTenant.deleteMany()
  await prisma.candidateProfile.deleteMany()
  await prisma.cmsStaffProfile.deleteMany()
  await prisma.tammiIdentityLink.deleteMany()
  await prisma.otpChallenge.deleteMany()
  await prisma.identityAccount.deleteMany()
  await prisma.cVTemplate.deleteMany()
  await prisma.packagePlan.deleteMany()

  const templateDefs = [
    { name: 'Tiêu chuẩn', tags: 'Đơn giản,ATS,Chuyên nghiệp', color: '#00B14F', layout: 'free-side' },
    { name: 'Tiêu chuẩn (ít kinh nghiệm)', tags: 'Đơn giản,ATS', color: '#2F80ED', layout: 'free-side' },
    { name: 'Ấn tượng 6', tags: 'Ấn tượng,Hiện đại,Chuyên nghiệp', color: '#1B1B2F', layout: 'free-side' },
    { name: 'Thanh lịch', tags: 'Chuyên nghiệp,ATS', color: '#0F766E', layout: 'free-side' },
    { name: 'Basic', tags: 'Đơn giản,ATS', color: '#334155', layout: 'free-side' },
    { name: 'Hiện đại 1', tags: 'Hiện đại,Ấn tượng', color: '#7C3AED', layout: 'free-side' },
    { name: 'Chuyên gia', tags: 'Chuyên nghiệp,ATS', color: '#B45309', layout: 'free-side' },
    { name: 'Harvard', tags: 'Harvard,ATS', color: '#991B1B', layout: 'free-side' },
    { name: 'Creative', tags: 'Ấn tượng,Hiện đại', color: '#DB2777', layout: 'free-side' },
    { name: 'ATS Classic', tags: 'ATS,Đơn giản', color: '#047857', layout: 'free-side' },
    // Pro — xem được, dùng cần gói Pro (chưa thanh toán thật)
    { name: 'Executive Gold', tags: 'Pro,Chuyên nghiệp,Ấn tượng', color: '#C9A227', layout: 'pro-executive' },
    { name: 'Timeline Elite', tags: 'Pro,Hiện đại,Chuyên nghiệp', color: '#0EA5E9', layout: 'pro-timeline' },
    { name: 'Magazine Pro', tags: 'Pro,Ấn tượng,Hiện đại', color: '#E11D48', layout: 'pro-magazine' },
    { name: 'Noir Premium', tags: 'Pro,Ấn tượng', color: '#111827', layout: 'pro-noir' },
    { name: 'Dual Column Lux', tags: 'Pro,Chuyên nghiệp,ATS', color: '#7C3AED', layout: 'pro-dual' },
    { name: 'Serif Classic Pro', tags: 'Pro,Harvard,Chuyên nghiệp', color: '#92400E', layout: 'pro-serif' },
  ] as const

  const templates = await Promise.all(
    templateDefs.map((tpl, i) =>
      prisma.cVTemplate.create({
        data: {
          code: i < 10 ? `TPL-${String(i + 1).padStart(2, '0')}` : `PRO-${String(i - 9).padStart(2, '0')}`,
          templateName: tpl.name,
          templateVersion: '1.0',
          schemaRef: tpl.tags,
          assetRef: tpl.color,
          isActive: true,
          previewUrl: tpl.layout,
        },
      }),
    ),
  )

  const freePlan = await prisma.packagePlan.create({
    data: {
      code: 'FREE',
      planName: 'Free',
      priceAmount: 0,
      durationDays: 365,
      jobPostQuota: 3,
      cvUnlockQuota: 5,
      hrSeatQuota: 2,
      jobRenewalMax: 1,
      isFree: true,
    },
  })

  const proPlan = await prisma.packagePlan.create({
    data: {
      code: 'PRO_DEMO',
      planName: 'Pro (demo TBD pricing)',
      priceAmount: 2_990_000,
      durationDays: 30,
      jobPostQuota: 30,
      cvUnlockQuota: 100,
      hrSeatQuota: 10,
      jobRenewalMax: 5,
      isFree: false,
    },
  })

  const candidate = await prisma.identityAccount.create({
    data: {
      phone: '+84901112233',
      accountType: 'Candidate',
      email: 'candidate@demo.tammi.jobs',
      authMethods: 'otp',
      lastLoginAt: new Date(),
      candidateProfile: {
        create: {
          displayName: 'Nguyễn Văn Ứng',
          headline: 'Frontend Developer',
          currentCity: 'Hà Nội',
          preferredLocations: JSON.stringify(['Hà Nội', 'TP. Hồ Chí Minh']),
          preferredIndustries: JSON.stringify(['Công nghệ thông tin', 'React', 'TypeScript']),
          expectedSalaryMin: 15_000_000,
          expectedSalaryMax: 25_000_000,
          experienceYears: 2,
        },
      },
    },
    include: { candidateProfile: true },
  })

  await prisma.cVDocument.create({
    data: {
      candidateId: candidate.candidateProfile!.id,
      sourceType: 'Builder',
      templateId: templates[0].id,
      title: 'CV Frontend',
      draftStatus: 'Ready',
      searchVisibility: false,
      contentJson: JSON.stringify({
        fullName: 'Nguyễn Văn Ứng',
        title: 'Frontend Developer',
        skills: ['React', 'TypeScript', 'CSS'],
        summary: '2 năm kinh nghiệm web frontend',
      }),
    },
  })

  const employerOwner = await prisma.identityAccount.create({
    data: {
      phone: '+84902223344',
      accountType: 'Employer',
      email: 'hr@demo.tammi.jobs',
      authMethods: 'otp',
      lastLoginAt: new Date(),
    },
  })

  const employer = await prisma.employerTenant.create({
    data: {
      legalName: 'CÔNG TY TNHH DEMO TAMMI JOBS',
      brandName: 'Demo Tammi Jobs',
      taxCode: '0123456789',
      representative: 'Trần Thị Quản',
      verificationStatus: 'Verified',
      description: 'Doanh nghiệp demo MVP — seed dữ liệu mẫu',
      locations: {
        create: [
          {
            label: 'Hà Nội HQ',
            address: '47 Nguyễn Tuân, Thanh Xuân',
            provinceCode: 'HN',
          },
          {
            label: 'TP.HCM',
            address: '24C Phan Đăng Lưu',
            provinceCode: 'HCM',
          },
        ],
      },
      memberships: {
        create: {
          employerAccountId: employerOwner.id,
          role: 'Owner',
          membershipStatus: 'Active',
        },
      },
      kycCases: {
        create: {
          documentRefs: JSON.stringify(['demo-gpkd.pdf', 'demo-mst.pdf']),
          reviewStatus: 'Approved',
          decisionAt: new Date(),
          reviewNote: 'Seed verified',
        },
      },
    },
    include: { locations: true },
  })

  const sub = await prisma.subscription.create({
    data: {
      employerId: employer.id,
      planId: freePlan.id,
      status: 'Active',
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 86400000),
    },
  })

  await prisma.entitlementLedger.createMany({
    data: [
      {
        employerId: employer.id,
        subscriptionId: sub.id,
        entitlementType: 'job_post',
        delta: freePlan.jobPostQuota,
        balanceAfter: freePlan.jobPostQuota,
        correlationRef: 'seed',
      },
      {
        employerId: employer.id,
        subscriptionId: sub.id,
        entitlementType: 'cv_unlock',
        delta: freePlan.cvUnlockQuota,
        balanceAfter: freePlan.cvUnlockQuota,
        correlationRef: 'seed',
      },
    ],
  })

  const job = await prisma.jobPosting.create({
    data: {
      employerId: employer.id,
      locationId: employer.locations[0].id,
      postingStatus: 'Draft',
      isFirstPostingForTenant: true,
    },
  })

  const publishedRev = await prisma.jobRevision.create({
    data: {
      jobId: job.id,
      revisionNumber: 1,
      title: 'Frontend Developer (React)',
      description:
        'Tham gia xây dựng Tammi Jobs Candidate Web/H5. Làm việc với React, TypeScript, API Jobs.',
      requirements: '1-3 năm React/TypeScript; hiểu REST API; tiếng Việt tốt',
      benefits: 'Hybrid, laptop, bảo hiểm',
      employmentType: 'FullTime',
      salaryMin: 15_000_000,
      salaryMax: 25_000_000,
      experienceLevel: '1-3 năm',
      category: 'IT / Phần mềm',
      city: 'Hà Nội',
      revisionStatus: 'Approved',
      submittedAt: new Date(),
    },
  })

  await prisma.jobPosting.update({
    where: { id: job.id },
    data: {
      postingStatus: 'Published',
      firstPublishedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 86400000),
      currentPublishedRevisionId: publishedRev.id,
    },
  })

  await prisma.jobRiskReview.create({
    data: {
      jobRevisionId: publishedRev.id,
      riskResult: 'Pass',
      ruleSetVersion: 'seed-1.0',
    },
  })

  const job2 = await prisma.jobPosting.create({
    data: {
      employerId: employer.id,
      locationId: employer.locations[1].id,
      postingStatus: 'Draft',
      isFirstPostingForTenant: false,
    },
  })
  const rev2 = await prisma.jobRevision.create({
    data: {
      jobId: job2.id,
      revisionNumber: 1,
      title: 'Nhân viên Kinh doanh B2B',
      description: 'Phát triển khách hàng doanh nghiệp cho nền tảng tuyển dụng.',
      requirements: 'Kinh nghiệm sales 1 năm+',
      benefits: 'Hoa hồng hấp dẫn',
      employmentType: 'FullTime',
      salaryMin: 10_000_000,
      salaryMax: 20_000_000,
      experienceLevel: '1-3 năm',
      category: 'Kinh doanh / Bán hàng',
      city: 'TP. Hồ Chí Minh',
      revisionStatus: 'Approved',
      submittedAt: new Date(),
    },
  })
  await prisma.jobPosting.update({
    where: { id: job2.id },
    data: {
      postingStatus: 'Published',
      firstPublishedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 86400000),
      currentPublishedRevisionId: rev2.id,
    },
  })

  const cmsPassword = await bcrypt.hash('Admin@123', 10)
  const cms = await prisma.identityAccount.create({
    data: {
      phone: '+84900000000',
      accountType: 'CmsStaff',
      email: 'cms@demo.tammi.jobs',
      passwordHash: cmsPassword,
      authMethods: 'password',
    },
  })
  await prisma.cmsStaffProfile.create({
    data: {
      accountId: cms.id,
      fullName: 'CMS Moderator',
      roles: JSON.stringify(['Moderator', 'KYC_Reviewer', 'Billing_Ops']),
    },
  })

  console.log('Seed complete')
  console.log('--- Demo accounts ---')
  console.log('Candidate OTP phone: +84901112233 (code 123456)')
  console.log('Employer  OTP phone: +84902223344 (code 123456)')
  console.log('CMS login phone: +84900000000 / password: Admin@123')
  console.log(`Employer tenant id: ${employer.id}`)
  console.log(`Free plan: ${freePlan.code}, Pro demo: ${proPlan.code}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
