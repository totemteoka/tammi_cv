const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? 'http://localhost:4000'
    : `${window.location.protocol}//${window.location.hostname}:4000`)

type ApiSuccess<T> = { success: true; data: T }
type ApiFailure = {
  success: false
  error: { code: string; message: string; details?: unknown }
}

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export type ApiJob = {
  id: string
  title: string
  description: string
  requirements: string
  benefits: string
  salaryMin: number | null
  salaryMax: number | null
  employmentType: string
  experienceLevel: string | null
  category: string | null
  city: string | null
  locationLabel: string | null
  address: string | null
  postingStatus: string
  expiresAt: string | null
  firstPublishedAt: string | null
  employer: {
    id: string
    name: string
    verificationStatus: string
    logoUrl: string | null
  }
}

function getToken() {
  return localStorage.getItem('tj_token')
}

export function setAuthToken(token: string | null) {
  if (token) localStorage.setItem('tj_token', token)
  else localStorage.removeItem('tj_token')
}

export function setEmployerId(employerId: string | null) {
  if (employerId) localStorage.setItem('tj_employer_id', employerId)
  else localStorage.removeItem('tj_employer_id')
}

export async function api<T>(
  path: string,
  init: RequestInit & { employerScoped?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.employerScoped) {
    const employerId = localStorage.getItem('tj_employer_id')
    if (employerId) headers.set('X-Employer-Id', employerId)
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  const json = (await res.json()) as ApiSuccess<T> | ApiFailure
  if (!res.ok || !json.success) {
    const err = !json.success
      ? json.error
      : { code: 'HTTP_ERROR', message: res.statusText, details: undefined }
    throw new ApiError(res.status, err.code, err.message, err.details)
  }
  return json.data
}

export function formatSalary(min: number | null, max: number | null) {
  if (min == null && max == null) return 'Thoả thuận'
  const fmt = (n: number) => `${Math.round(n / 1_000_000)} triệu`
  if (min != null && max != null) return `${fmt(min)} - ${fmt(max)}`
  if (min != null) return `Từ ${fmt(min)}`
  return `Đến ${fmt(max!)}`
}

export type JobCreateInput = {
  title: string
  description: string
  requirements?: string
  benefits?: string
  employmentType?: string
  salaryMin?: number
  salaryMax?: number
  experienceLevel?: string
  category?: string
  city?: string
  submitForReview?: boolean
  /** Thời hạn đăng tin (ngày), mặc định 30 */
  expireDays?: number
}

export type JobListSort = 'newest' | 'oldest' | 'salary_desc' | 'salary_asc' | 'updated'

export const jobsApi = {
  list: (
    params: {
      keyword?: string
      city?: string
      category?: string
      featured?: boolean
      sort?: JobListSort
      page?: number
      pageSize?: number
    } = {},
  ) => {
    const q = new URLSearchParams()
    if (params.keyword) q.set('keyword', params.keyword)
    if (params.city) q.set('city', params.city)
    if (params.category) q.set('category', params.category)
    if (params.featured) q.set('featured', '1')
    if (params.sort) q.set('sort', params.sort)
    if (params.page) q.set('page', String(params.page))
    if (params.pageSize) q.set('pageSize', String(params.pageSize))
    const qs = q.toString()
    return api<{
      items: ApiJob[]
      total: number
      page: number
      pageSize: number
      sort?: JobListSort
      featured?: boolean
    }>(`/api/jobs${qs ? `?${qs}` : ''}`)
  },
  detail: (id: string) => api<ApiJob>(`/api/jobs/${id}`),
  marketStats: () =>
    api<{
      asOf: string
      openJobs: number
      newJobsToday: number
      hiringCompanies: number
      candidates: number
      brands: number
    }>('/api/jobs/market-stats'),
  create: (payload: JobCreateInput) =>
    api<{
      id: string
      postingStatus: string
      revisions?: Array<{ title: string }>
    }>('/api/jobs', {
      method: 'POST',
      employerScoped: true,
      body: JSON.stringify(payload),
    }),
  mine: () =>
    api<
      Array<{
        id: string
        postingStatus: string
        expiresAt: string | null
        firstPublishedAt: string | null
        updatedAt: string
        revisions: Array<{ title: string; revisionNumber: number }>
        currentPublishedRevision: { title: string } | null
      }>
    >('/api/jobs/employer/mine', { employerScoped: true }),
  updateStatus: (
    jobId: string,
    payload: { postingStatus: 'Published' | 'Paused' | 'Closed'; extendDays?: number },
  ) =>
    api(`/api/jobs/${jobId}/status`, {
      method: 'PATCH',
      employerScoped: true,
      body: JSON.stringify(payload),
    }),
}

export const authApi = {
  requestOtp: (phone: string, accountType: 'Candidate' | 'Employer') =>
    api<{
      phone: string
      accountType: string
      existingAccountType: 'Candidate' | 'Employer' | 'CmsStaff' | null
      expiresInSec: number
      devCode?: string
    }>('/api/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phone, accountType }),
    }),
  verifyOtp: (payload: {
    phone: string
    code: string
    accountType: 'Candidate' | 'Employer'
    displayName?: string
    intent?: 'login' | 'register'
  }) =>
    api<{
      token: string
      account: { id: string; accountType: string; phone: string; email?: string | null }
      memberships: Array<{ employerId: string; role: string; brandName: string }>
    }>('/api/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => api('/api/auth/me'),
  registerEmployer: (payload: {
    legalName: string
    brandName?: string
    taxCode?: string
    representative?: string
    locationLabel?: string
    address?: string
    provinceCode?: string
  }) =>
    api<{ id: string; legalName: string; brandName: string | null }>('/api/auth/register-employer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export type CandidateProfile = {
  id: string
  accountId: string
  phone: string | null
  email: string | null
  displayName: string | null
  headline: string | null
  dateOfBirth: string | null
  age: number | null
  gender: string | null
  currentCity: string | null
  preferredLocations: string[]
  preferredIndustries: string[]
  expectedSalaryMin: number | null
  expectedSalaryMax: number | null
  experienceYears: number | null
  profileUpdatedAt: string
  createdAt: string
}

export type CandidateProfileInput = {
  displayName?: string
  headline?: string | null
  dateOfBirth?: string | null
  gender?: 'Nam' | 'Nữ' | 'Khác' | null
  currentCity?: string | null
  email?: string | null
  preferredLocations?: string[]
  preferredIndustries?: string[]
  expectedSalaryMin?: number | null
  expectedSalaryMax?: number | null
  experienceYears?: number | null
}

export const candidatesApi = {
  me: () => api<CandidateProfile>('/api/candidates/me'),
  save: (payload: CandidateProfileInput) =>
    api<CandidateProfile>('/api/candidates/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}

export type EmployerProfile = {
  id: string
  legalName: string
  brandName: string | null
  description: string | null
  representative: string | null
  taxCode: string | null
  logoUrl: string | null
  verificationStatus: string
  membershipRole?: string
}

export const employersApi = {
  me: () => api<EmployerProfile>('/api/employers/me', { employerScoped: true }),
  update: (payload: {
    legalName?: string
    brandName?: string | null
    description?: string | null
    representative?: string | null
    taxCode?: string | null
    logoUrl?: string | null
  }) =>
    api<EmployerProfile>('/api/employers/me', {
      method: 'PATCH',
      employerScoped: true,
      body: JSON.stringify(payload),
    }),
}

export type CvTemplate = {
  id: string
  code: string
  templateName: string
  schemaRef?: string | null
  assetRef?: string | null
  previewUrl?: string | null
}

export type CvDocument = {
  id: string
  title: string
  draftStatus: string
  sourceType: string
  contentJson?: string
  templateId?: string | null
  updatedAt: string
  template?: CvTemplate | null
}

export type CvContent = {
  fullName: string
  title: string
  email: string
  phone: string
  address: string
  objective: string
  experience: string
  education: string
  skills: string
  certifications: string
}

export const cvsApi = {
  templates: () => api<CvTemplate[]>('/api/cvs/templates'),
  mine: () => api<CvDocument[]>('/api/cvs/me'),
  get: (cvId: string) => api<CvDocument>(`/api/cvs/me/${cvId}`),
  create: (payload: {
    title: string
    templateId: string
    content?: Partial<CvContent>
    draftStatus?: 'Draft' | 'Ready'
    sourceType?: 'Builder' | 'Upload'
  }) =>
    api<CvDocument>('/api/cvs/me', {
      method: 'POST',
      body: JSON.stringify({
        sourceType: 'Builder',
        ...payload,
      }),
    }),
  update: (
    cvId: string,
    payload: {
      title?: string
      content?: Partial<CvContent>
      draftStatus?: 'Draft' | 'Ready' | 'Archived'
    },
  ) =>
    api<CvDocument>(`/api/cvs/me/${cvId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  savedJobs: () =>
    api<{ items: Array<{ jobId: string; createdAt: string; job: ApiJob }>; total: number }>(
      '/api/cvs/saved-jobs',
    ),
  saveJob: (jobId: string) =>
    api(`/api/cvs/saved-jobs/${jobId}`, { method: 'POST' }),
  unsaveJob: (jobId: string) =>
    api(`/api/cvs/saved-jobs/${jobId}`, { method: 'DELETE' }),
}

export type EmployerApplication = {
  id: string
  confirmationCode: string
  canonicalStatus: string
  submittedAt: string
  candidate: {
    id: string
    displayName: string | null
    headline: string | null
    contactMasked: boolean
  }
  snapshot: {
    id: string
    capturedAt: string
    preview: {
      title?: string
      contentJson?: Partial<{
        fullName: string
        title: string
        email: string
        phone: string
        address: string
        objective: string
        experience: string
        education: string
        skills: string
        certifications: string
      }>
      fileUrl?: string | null
    }
  }
  job: {
    id: string
    currentPublishedRevision: { title: string } | null
  }
  history: Array<{
    id: string
    fromStatus: string | null
    toStatus: string
    note: string | null
    changedAt: string
  }>
}

export const applicationsApi = {
  mine: () =>
    api<
      Array<{
        id: string
        confirmationCode: string
        canonicalStatus: string
        submittedAt: string
        job: {
          id: string
          postingStatus: string
          expiresAt: string | null
          currentPublishedRevision: { title: string } | null
          employer: { brandName: string | null; legalName: string }
        }
        history?: Array<{
          id: string
          fromStatus: string | null
          toStatus: string
          note: string | null
          changedAt: string
        }>
      }>
    >('/api/applications/me'),
  apply: (payload: {
    jobId: string
    cvId: string
    screeningAnswers?: Array<{ questionId: string; answerValue: string }>
  }) =>
    api<{ id: string; confirmationCode: string; canonicalStatus: string }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  employerList: (jobId?: string) => {
    const q = jobId ? `?jobId=${encodeURIComponent(jobId)}` : ''
    return api<EmployerApplication[]>(`/api/applications/employer${q}`, {
      employerScoped: true,
    })
  },
  updateStatus: (
    applicationId: string,
    payload: {
      status: 'Submitted' | 'Viewed' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Rejected'
      note?: string
    },
  ) =>
    api(`/api/applications/${applicationId}/status`, {
      method: 'PATCH',
      employerScoped: true,
      body: JSON.stringify(payload),
    }),
}

export const adminApi = {
  login: (phone: string, password: string) =>
    api<{
      token: string
      account: { id: string; accountType: string; phone: string }
    }>('/api/auth/cms/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    }),
  dashboard: () =>
    api<{
      pendingKyc: number
      pendingJobs: number
      pendingRevisions: number
      pendingOrders: number
      applications: number
      consultNew: number
    }>('/api/admin/dashboard'),
  consultList: (status?: string) => {
    const q = status && status !== 'Tất cả' ? `?status=${encodeURIComponent(status)}` : ''
    return api<
      Array<{
        id: string
        accountId: string
        fullName: string
        email: string
        phone: string
        city: string
        need: string
        status: string
        note: string | null
        createdAt: string
        updatedAt: string
        account: { phone: string; accountType: string; email: string | null }
      }>
    >(`/api/admin/consult${q}`)
  },
  consultUpdate: (id: string, payload: { status?: 'New' | 'Contacted' | 'Closed'; note?: string | null }) =>
    api(`/api/admin/consult/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  kycList: () =>
    api<
      Array<{
        id: string
        reviewStatus: string
        reviewNote: string | null
        createdAt: string
        decisionAt: string | null
        employer: {
          id: string
          legalName: string
          brandName: string | null
          taxCode: string | null
          representative: string | null
          verificationStatus: string
          ownerPhone: string | null
          ownerEmail: string | null
        }
      }>
    >('/api/admin/kyc'),
  kycDecision: (caseId: string, decision: 'Approved' | 'Rejected' | 'NeedMoreInfo', reviewNote?: string) =>
    api(`/api/admin/kyc/${caseId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewNote }),
    }),
  moderationJobs: () =>
    api<{
      pendingJobs: Array<{
        id: string
        postingStatus: string
        createdAt: string
        employer: { legalName: string; brandName: string | null }
        revisions: Array<{ id: string; title: string; revisionNumber: number }>
      }>
      pendingRevisions: Array<{
        id: string
        title: string
        revisionNumber: number
        job: { id: string; employer: { legalName: string; brandName: string | null } }
      }>
    }>('/api/admin/moderation/jobs'),
  jobs: () =>
    api<
      Array<{
        id: string
        postingStatus: string
        featuredOnHome: boolean
        title: string
        description: string
        requirements: string
        benefits: string
        employmentType: string
        salaryMin: number | null
        salaryMax: number | null
        experienceLevel: string | null
        category: string | null
        city: string | null
        firstPublishedAt: string | null
        expiresAt: string | null
        updatedAt: string
        employer: { id: string; legalName: string; brandName: string | null }
      }>
    >('/api/admin/jobs'),
  createJob: (payload: {
    title: string
    description: string
    requirements?: string
    benefits?: string
    employmentType?: string
    salaryMin?: number | null
    salaryMax?: number | null
    experienceLevel?: string | null
    category?: string | null
    city?: string | null
    postingStatus?: 'Draft' | 'Published' | 'Paused' | 'Closed'
    featuredOnHome?: boolean
  }) =>
    api('/api/admin/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateJob: (
    jobId: string,
    payload: {
      title?: string
      description?: string
      requirements?: string
      benefits?: string
      employmentType?: string
      salaryMin?: number | null
      salaryMax?: number | null
      experienceLevel?: string | null
      category?: string | null
      city?: string | null
      postingStatus?: 'Draft' | 'Published' | 'Paused' | 'Closed' | 'Expired' | 'Rejected'
      featuredOnHome?: boolean
    },
  ) =>
    api(`/api/admin/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  decideJob: (jobId: string, decision: 'Approved' | 'Rejected', note?: string) =>
    api(`/api/admin/moderation/jobs/${jobId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }),
  decideRevision: (revisionId: string, decision: 'Approved' | 'Rejected', note?: string) =>
    api(`/api/admin/moderation/revisions/${revisionId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }),
  orders: () =>
    api<
      Array<{
        id: string
        amount: number
        status: string
        createdAt: string
        employer: { legalName: string; brandName: string | null }
        plan: { planName: string; code: string }
        evidences: Array<{ id: string; bankReference: string | null; verificationStatus: string }>
      }>
    >('/api/admin/orders'),
  activateOrder: (orderId: string, note?: string) =>
    api(`/api/admin/orders/${orderId}/activate`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  lookupCandidates: (phone: string) =>
    api<{
      query: string
      count: number
      items: Array<{
        accountId: string
        phone: string
        email: string | null
        accountStatus: string
        lastLoginAt: string | null
        createdAt: string
        profile: {
          id: string
          displayName: string | null
          headline: string | null
          currentCity: string | null
          experienceYears: number | null
          expectedSalaryMin: number | null
          expectedSalaryMax: number | null
          preferredIndustries: string[]
          profileUpdatedAt: string
        } | null
        cvCount: number
        applicationCount: number
      }>
    }>(`/api/admin/lookup/candidates?phone=${encodeURIComponent(phone)}`),
  lookupEmployers: (phone: string) =>
    api<{
      query: string
      count: number
      items: Array<{
        accountId: string
        phone: string
        email: string | null
        accountStatus: string
        lastLoginAt: string | null
        createdAt: string
        employers: Array<{
          membershipRole: string
          employerId: string
          legalName: string
          brandName: string | null
          taxCode: string | null
          representative: string | null
          verificationStatus: string
          jobCount: number
          memberCount: number
          latestKyc: {
            id: string
            reviewStatus: string
            reviewNote: string | null
            decisionAt: string | null
          } | null
        }>
      }>
    }>(`/api/admin/lookup/employers?phone=${encodeURIComponent(phone)}`),
  getAccount: (accountId: string) =>
    api<{
      account: {
        id: string
        phone: string
        email: string | null
        accountType: string
        accountStatus: string
        lastLoginAt: string | null
        createdAt: string
      }
      profile: {
        id: string
        displayName: string | null
        headline: string | null
        currentCity: string | null
        experienceYears: number | null
        expectedSalaryMin: number | null
        expectedSalaryMax: number | null
        preferredIndustries: string[]
        profileUpdatedAt: string
      } | null
      cvs: Array<{
        id: string
        title: string
        draftStatus: string
        sourceType: string
        templateName: string | null
        templateCode?: string | null
        fileUrl?: string | null
        searchVisibility?: boolean
        content?: Record<string, unknown>
        updatedAt: string
        createdAt: string
      }>
      applications: Array<{
        id: string
        confirmationCode: string
        canonicalStatus: string
        submittedAt: string
        sourceChannel?: string
        jobTitle: string
        jobCity?: string | null
        jobCategory?: string | null
        employerName: string
        snapshotPreview?: Record<string, unknown>
        screeningAnswers?: Array<{ questionId: string; answerValue: string }>
        history?: Array<{
          fromStatus: string | null
          toStatus: string
          note: string | null
          changedAt: string
        }>
      }>
      employers?: Array<{
        membershipRole: string
        employerId: string
        legalName: string
        brandName: string | null
        taxCode: string | null
        representative: string | null
        verificationStatus: string
        latestKyc: {
          id: string
          reviewStatus: string
          reviewNote: string | null
        } | null
      }>
      jobs: Array<{
        id: string
        postingStatus: string
        title: string
        city: string | null
        category: string | null
        employerName: string
        updatedAt: string
        firstPublishedAt: string | null
      }>
      warnings: Array<{
        id: string
        eventType: string
        title: string
        body: string
        createdAt: string
        deliveryStatus: string
      }>
    }>(`/api/admin/accounts/${accountId}`),
  setAccountStatus: (
    accountId: string,
    payload: { accountStatus: 'Active' | 'Suspended' | 'Locked'; note?: string },
  ) =>
    api<{ id: string; phone: string; accountStatus: string }>(
      `/api/admin/accounts/${accountId}/status`,
      { method: 'PATCH', body: JSON.stringify(payload) },
    ),
  warnAccount: (
    accountId: string,
    payload?: { kind?: 'update_profile' | 'general'; message?: string },
  ) =>
    api<{ id: string; title: string; body: string; createdAt: string }>(
      `/api/admin/accounts/${accountId}/warn`,
      { method: 'POST', body: JSON.stringify(payload ?? { kind: 'update_profile' }) },
    ),
}

export type UserNotification = {
  id: string
  eventType: string
  channel: string
  title: string
  body: string
  deliveryStatus: string
  createdAt: string
  unread: boolean
  refId?: string | null
}

export const notificationsApi = {
  listMine: () =>
    api<{ unreadCount: number; items: UserNotification[] }>('/api/notifications/me'),
  markRead: (id: string) =>
    api<{ id: string; deliveryStatus: string }>(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    }),
  markAllRead: () =>
    api<{ updated: number }>('/api/notifications/me/read-all', { method: 'POST' }),
}

export type FeaturedBrand = {
  id: string
  name: string
  industry: string
  jobsCount: number
  logoUrl: string
  coverUrl: string | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  updatedAt: string
  createdAt: string
}

export type FeaturedBrandDetail = FeaturedBrand & {
  related: FeaturedBrand[]
}

export const consultApi = {
  quota: () =>
    api<{ used: number; maxPerDay: number; remainingToday: number }>('/api/consult/quota'),
  submit: (payload: {
    fullName: string
    email: string
    phone: string
    city: string
    need: string
  }) =>
    api<{
      id: string
      remainingToday: number
      maxPerDay: number
    }>('/api/consult', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const brandsApi = {
  list: (industry?: string) => {
    const q = industry && industry !== 'Tất cả' ? `?industry=${encodeURIComponent(industry)}` : ''
    return api<{ industries: string[]; items: FeaturedBrand[] }>(`/api/brands${q}`)
  },
  get: (id: string) => api<FeaturedBrandDetail>(`/api/brands/${id}`),
  adminList: () =>
    api<{ industries: string[]; items: FeaturedBrand[] }>('/api/brands/admin'),
  create: (payload: {
    name: string
    industry: string
    jobsCount?: number
    logoUrl: string
    coverUrl?: string | null
    isFeatured?: boolean
    isActive?: boolean
    sortOrder?: number
  }) =>
    api<FeaturedBrand>('/api/brands/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: Partial<{
      name: string
      industry: string
      jobsCount: number
      logoUrl: string
      coverUrl: string | null
      isFeatured: boolean
      isActive: boolean
      sortOrder: number
    }>,
  ) =>
    api<FeaturedBrand>(`/api/brands/admin/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    api<{ removed: boolean }>(`/api/brands/admin/${id}`, { method: 'DELETE' }),
}
