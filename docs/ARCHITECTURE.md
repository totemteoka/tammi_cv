# Tammi Jobs — Architecture Base (MVP Core)

> Source authority: Drive DOCS README + T02/T03/T08. Product Baseline = **DRAFT / NOT ACTIVATED**. This codebase is an engineering scaffold for development, not a claim of Dev-Ready approval.

## Surfaces

| Surface | Path | Role |
| --- | --- | --- |
| Candidate Web (clone UI) | `/` Vite React app | Job discovery UI (wiring to API in progress) |
| API | `server/` Express + Prisma | Recruitment Core System of Record |
| DB | SQLite (default) / Postgres (docker) | Logical entities from T03 Data Dictionary |

## Core modules (API)

- `POST /api/auth/otp/*` — Candidate/Employer OTP login (phone types separated)
- `POST /api/auth/register-employer` — create tenant + Owner membership + Free plan
- `GET /api/jobs` — public search (guest OK)
- `POST /api/jobs` — employer create/post (KYC gate for first publish)
- `POST /api/applications` — apply once per candidate+job, immutable CV snapshot
- `GET/POST /api/cvs/*` — 10 templates, multi-CV, privacy default private
- `POST /api/employers/me/kyc` — submit KYC
- `POST /api/billing/orders` — bank transfer order (no auto-activate)
- `POST /api/admin/*` — KYC/job moderation + manual order activation

## Business invariants encoded

1. Candidate phone ≠ Employer phone account types (W2-01)
2. One application per `(candidateId, jobId)` (W2-11)
3. CV snapshot immutable after apply (Q17 / BR-06)
4. First public job requires Verified KYC (W2-04)
5. Published job stays visible while revision pending (B-05)
6. Order/evidence upload does not activate subscription (W2-21)
7. Tammi OpenID/Chat/Meeting = EXTERNAL stubs (T08)

## Run

```bash
# API
cd server
npm install
npm run db:push
npm run db:seed
npm run dev

# Web
cd ..
npm install
npm run dev
```

Demo accounts (seed):

- Candidate: `+84901112233` / OTP `123456`
- Employer: `+84902223344` / OTP `123456`
- CMS: `+84900000000` / `Admin@123`
