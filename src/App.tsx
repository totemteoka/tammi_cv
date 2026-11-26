import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthModal, { type AuthMode } from './components/AuthModal'
import { AuthProvider } from './lib/auth'
import HomePage from './pages/HomePage'
import EmployerPage from './pages/EmployerPage'
import CmsPage from './pages/CmsPage'
import CandidateProfilePage from './pages/CandidateProfilePage'
import CvTemplatesPage from './pages/CvTemplatesPage'
import CvBuilderPage from './pages/CvBuilderPage'
import MyCvsPage from './pages/MyCvsPage'
import EmployerJobCreatePage from './pages/EmployerJobCreatePage'
import EmployerJobsManagePage from './pages/EmployerJobsManagePage'
import EmployerApplicantsPage from './pages/EmployerApplicantsPage'
import ToolsPage from './pages/ToolsPage'
import ToolDetailPage from './pages/ToolDetailPage'
import JobDetailPage from './pages/JobDetailPage'
import JobsListPage from './pages/JobsListPage'
import MyApplicationsPage from './pages/MyApplicationsPage'
import BrandDetailPage from './pages/BrandDetailPage'
import CvReviewPage from './pages/CvReviewPage'

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      const el = document.getElementById(id)
      if (el) {
        requestAnimationFrame(() => el.scrollIntoView())
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname, hash])

  return null
}

function AppRoutes() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const location = useLocation()
  const isCms = location.pathname.startsWith('/cms')
  const defaultAccountType = location.pathname.startsWith('/tuyendung') ? 'Employer' : 'Candidate'

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode)
    setAuthOpen(true)
  }

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage onOpenAuth={openAuth} />} />
        <Route path="/viec-lam" element={<JobsListPage onOpenAuth={openAuth} />} />
        <Route path="/viec-lam/:jobId" element={<JobDetailPage onOpenAuth={openAuth} />} />
        <Route path="/viec-da-ung-tuyen" element={<MyApplicationsPage onOpenAuth={openAuth} />} />
        <Route path="/thuong-hieu/:brandId" element={<BrandDetailPage onOpenAuth={openAuth} />} />
        <Route path="/ho-so" element={<CandidateProfilePage onOpenAuth={openAuth} />} />
        <Route path="/mau-cv" element={<CvTemplatesPage onOpenAuth={openAuth} />} />
        <Route path="/cv-cua-toi" element={<MyCvsPage onOpenAuth={openAuth} />} />
        <Route path="/cv-review" element={<CvReviewPage onOpenAuth={openAuth} />} />
        <Route path="/tao-cv/:templateId" element={<CvBuilderPage onOpenAuth={openAuth} />} />
        <Route path="/cv/:cvId" element={<CvBuilderPage onOpenAuth={openAuth} />} />
        <Route path="/tuyendung" element={<EmployerPage onOpenAuth={openAuth} />} />
        <Route path="/tuyendung/tin-dang" element={<EmployerJobsManagePage onOpenAuth={openAuth} />} />
        <Route path="/tuyendung/dang-tin" element={<EmployerJobCreatePage onOpenAuth={openAuth} />} />
        <Route path="/tuyendung/ung-vien" element={<EmployerApplicantsPage onOpenAuth={openAuth} />} />
        <Route path="/cms" element={<CmsPage />} />
        <Route path="/cong-cu" element={<ToolsPage onOpenAuth={openAuth} />} />
        <Route path="/cong-cu/:toolSlug" element={<ToolDetailPage onOpenAuth={openAuth} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!isCms && (
        <AuthModal
          open={authOpen}
          mode={authMode}
          onClose={() => setAuthOpen(false)}
          onSwitchMode={setAuthMode}
          defaultAccountType={defaultAccountType}
        />
      )}
    </>
  )
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

  return (
    <AuthProvider>
      <BrowserRouter basename={basename}>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
