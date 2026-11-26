# Tammi Jobs

Nền tảng tuyển dụng (Candidate / Employer / Admin CMS / Billing) theo bộ tài liệu DOCS trên Drive.

> Product Baseline hiện **DRAFT / NOT ACTIVATED**. Code này là base kỹ thuật để phát triển MVP Core.

## Cấu trúc

```
├── src/                 # Candidate web (Vite + React)
├── server/              # API Express + Prisma (System of Record)
├── docs/                # README DOCS + architecture notes
├── docker-compose.yml   # Postgres (optional)
└── public/              # static assets
```

## Chạy nhanh

### 1) API + SQLite

```bash
cd server
npm install
npm run db:push
npm run db:seed
npm run dev
```

API: http://localhost:4000  
Health: http://localhost:4000/health

### 2) Web

```bash
npm install
npm run dev
```

Web: http://localhost:5173

### Demo accounts (seed)

| Role | Phone | Secret |
| --- | --- | --- |
| Candidate | `+84901112233` | OTP `123456` |
| Employer | `+84902223344` | OTP `123456` |
| CMS | `+84900000000` | Password `Admin@123` |

## API flow chuẩn (MVP Core)

1. `POST /api/auth/otp/request` → `POST /api/auth/otp/verify`
2. Employer: `POST /api/auth/register-employer` (nếu chưa có tenant)
3. Employer KYC: `POST /api/employers/me/kyc` (+ header `X-Employer-Id`)
4. CMS duyệt KYC: `POST /api/admin/kyc/:id/decision`
5. Đăng tin: `POST /api/jobs`
6. Ứng viên tạo CV: `POST /api/cvs/me` → nộp: `POST /api/applications`
7. Billing: `POST /api/billing/orders` → upload evidence → CMS `activate` (không auto)

Chi tiết: `docs/ARCHITECTURE.md` và `docs/Tammi_Jobs_Developer_README.txt`.
