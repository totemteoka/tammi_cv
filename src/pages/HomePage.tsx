import { useState } from 'react'
import Header from '../components/Header'
import Hero from '../components/Hero'
import FeaturedJobs from '../components/FeaturedJobs'
import CandidateWorkbench from '../components/CandidateWorkbench'
import ProCompanies from '../components/ProCompanies'
import JobMarket from '../components/JobMarket'
import ActiveJobs from '../components/ActiveJobs'
import TopCategories from '../components/TopCategories'
import PersonalBrand from '../components/PersonalBrand'
import Tools from '../components/Tools'
import AppPromo from '../components/AppPromo'
import Footer from '../components/Footer'
import FloatingBar from '../components/FloatingBar'
import NotificationBanner from '../components/NotificationBanner'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

export default function HomePage({ onOpenAuth }: Props) {
  const [search, setSearch] = useState({ keyword: '', city: '' })

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <NotificationBanner />
      <main>
        <Hero
          keyword={search.keyword}
          city={search.city}
          onSearch={(payload) => setSearch(payload)}
        />
        <FeaturedJobs keyword={search.keyword} city={search.city} onOpenAuth={onOpenAuth} />
        <CandidateWorkbench />
        <ProCompanies />
        <JobMarket />
        <ActiveJobs />
        <TopCategories />
        <PersonalBrand />
        <Tools />
        <AppPromo />
      </main>
      <Footer />
      <FloatingBar onOpenAuth={onOpenAuth} />
    </>
  )
}
