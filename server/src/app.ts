import cors from 'cors'
import express from 'express'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import adminRoutes from './modules/admin/admin.routes.js'
import applicationsRoutes from './modules/applications/applications.routes.js'
import authRoutes from './modules/auth/auth.routes.js'
import billingRoutes from './modules/billing/billing.routes.js'
import candidatesRoutes from './modules/candidates/candidates.routes.js'
import cvsRoutes from './modules/cvs/cvs.routes.js'
import brandsRoutes from './modules/brands/brands.routes.js'
import consultRoutes from './modules/consult/consult.routes.js'
import employersRoutes from './modules/employers/employers.routes.js'
import jobsRoutes from './modules/jobs/jobs.routes.js'
import notificationsRoutes from './modules/notifications/notifications.routes.js'

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '2mb' }))
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))

  const apiInfo = {
    name: 'Tammi Jobs API',
    version: '0.1.0',
    status: 'ok',
    env: env.NODE_ENV,
    docsBaseline: 'DRAFT_NOT_ACTIVATED',
    endpoints: {
      health: 'GET /health',
      apiMap: 'GET /api',
      auth: [
        'POST /api/auth/otp/request',
        'POST /api/auth/otp/verify',
        'GET /api/auth/me',
        'POST /api/auth/cms/login',
        'POST /api/auth/register-employer',
      ],
      jobs: [
        'GET /api/jobs',
        'GET /api/jobs/market-stats',
        'GET /api/jobs/:id',
        'POST /api/jobs',
        'GET /api/jobs/employer/mine',
      ],
      candidates: ['GET /api/candidates/me', 'PUT /api/candidates/me', 'PATCH /api/candidates/me'],
      cvs: ['GET /api/cvs/templates', 'GET /api/cvs/me', 'POST /api/cvs/me'],
      applications: ['POST /api/applications', 'GET /api/applications/me', 'GET /api/applications/employer'],
      employers: ['GET /api/employers/me', 'POST /api/employers/me/kyc'],
      billing: ['GET /api/billing/plans', 'POST /api/billing/orders', 'GET /api/billing/me/subscriptions'],
      admin: [
        'GET /api/admin/dashboard',
        'GET /api/admin/kyc',
        'GET /api/admin/moderation/jobs',
        'GET /api/admin/consult',
        'PATCH /api/admin/consult/:id',
      ],
      brands: [
        'GET /api/brands',
        'GET /api/brands/:id',
        'GET /api/brands/admin',
        'POST /api/brands/admin',
        'PATCH /api/brands/admin/:id',
      ],
      consult: ['POST /api/consult', 'GET /api/consult/quota'],
    },
    webUi: env.CORS_ORIGIN,
    notes: [
      'Đây là API server (JSON), không phải giao diện web.',
      'Mở web UI tại Vite: ' + env.CORS_ORIGIN,
      'Thử nhanh: GET /health hoặc GET /api/jobs',
    ],
  }

  app.get('/', (_req, res) => {
    const accept = String(_req.headers.accept ?? '')
    if (accept.includes('text/html')) {
      res.type('html').send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tammi Jobs API</title>
  <style>
    body{font-family:Inter,system-ui,sans-serif;margin:0;background:#0b1f17;color:#e8fff3}
    main{max-width:840px;margin:0 auto;padding:48px 24px}
    h1{color:#00b14f;margin:0 0 8px}
    a{color:#7dffa8}
    code,pre{background:#123126;border-radius:8px;padding:2px 6px}
    pre{padding:14px;overflow:auto}
    .ok{display:inline-block;background:#00b14f;color:#fff;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700}
    ul{line-height:1.7}
  </style>
</head>
<body>
  <main>
    <div class="ok">API RUNNING</div>
    <h1>Tammi Jobs API</h1>
    <p>Server đang chạy bình thường. Đây là backend JSON, không phải trang UI.</p>
    <ul>
      <li><a href="/health">/health</a></li>
      <li><a href="/api">/api</a> — danh sách module</li>
      <li><a href="/api/jobs">/api/jobs</a> — việc làm public</li>
      <li>Web UI: <a href="${env.CORS_ORIGIN}">${env.CORS_ORIGIN}</a></li>
    </ul>
    <pre>${JSON.stringify(apiInfo, null, 2)}</pre>
  </main>
</body>
</html>`)
      return
    }
    res.json({ success: true, data: apiInfo })
  })

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'tammi-jobs-api',
        status: 'ok',
        env: env.NODE_ENV,
        docsBaseline: 'DRAFT_NOT_ACTIVATED',
      },
    })
  })

  app.get('/api', (_req, res) => {
    res.json({
      success: true,
      data: apiInfo,
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/jobs', jobsRoutes)
  app.use('/api/candidates', candidatesRoutes)
  app.use('/api/cvs', cvsRoutes)
  app.use('/api/applications', applicationsRoutes)
  app.use('/api/employers', employersRoutes)
  app.use('/api/billing', billingRoutes)
  app.use('/api/brands', brandsRoutes)
  app.use('/api/consult', consultRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/notifications', notificationsRoutes)

  app.use(errorHandler)
  return app
}
