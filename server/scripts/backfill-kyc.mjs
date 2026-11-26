import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Đổi tên seed cho đúng tiếng Việt
  await prisma.employerTenant.updateMany({
    where: { brandName: 'Tammi Demo Corp' },
    data: {
      brandName: 'Demo Tammi Jobs',
      description: 'Doanh nghiệp demo MVP — seed dữ liệu mẫu',
    },
  })

  const employers = await prisma.employerTenant.findMany({
    include: {
      kycCases: true,
      memberships: { include: { account: { select: { phone: true } } } },
    },
  })

  for (const e of employers) {
    console.log(
      `- ${e.brandName ?? e.legalName} | verify=${e.verificationStatus} | kyc=${e.kycCases.length} | phone=${e.memberships[0]?.account.phone ?? '—'}`,
    )
    if (e.kycCases.length === 0) {
      const approved = e.verificationStatus === 'Verified'
      await prisma.employerKYC.create({
        data: {
          employerId: e.id,
          documentRefs: JSON.stringify(
            e.taxCode ? [`mst:${e.taxCode}`] : ['backfill'],
          ),
          reviewStatus: approved ? 'Approved' : 'Submitted',
          reviewNote: approved ? 'Backfill theo verificationStatus=Verified' : 'Backfill — chờ CMS duyệt',
          decisionAt: approved ? new Date() : null,
        },
      })
      console.log(`  -> created KYC (${approved ? 'Approved' : 'Submitted'})`)
    }
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
