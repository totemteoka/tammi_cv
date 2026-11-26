import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { ToolIcon } from '../components/ToolIcons'
import { toolsCalculators, toolsDiscover } from '../data/toolsMenu'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

export default function ToolsPage({ onOpenAuth }: Props) {
  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="tools-page">
        <section className="tools-page__hero">
          <div className="container">
            <p className="tools-page__eyebrow">Công cụ TopCV</p>
            <h1>Công cụ vượt trội cho sự nghiệp của bạn</h1>
            <p className="tools-page__lead">
              Trắc nghiệm nghề nghiệp, tính lương Gross-Net, thuế TNCN và nhiều tiện ích hỗ trợ
              ứng viên mỗi ngày.
            </p>
          </div>
        </section>

        <section className="section tools-page__section" id="interview">
          <div className="container">
            <h2 className="section__title">Khám phá và nâng cấp bản thân</h2>
            <div className="tools-hub-grid">
              {toolsDiscover.map((tool) => (
                <Link key={tool.id} to={tool.href.replace(/#.*$/, '')} className="tool-card" id={tool.id}>
                  <div className="tool-card__icon" style={{ background: tool.color }}>
                    <ToolIcon name={tool.icon} size={24} />
                  </div>
                  <div className="tool-card__body">
                    <div className="tool-card__title">
                      {tool.title}
                      {tool.badge ? <span className="nav-mega__badge">{tool.badge}</span> : null}
                    </div>
                    <div className="tool-card__desc">Khám phá ngay →</div>
                  </div>
                  <ArrowRight size={16} className="tool-card__chev" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="section tools-section tools-page__section">
          <div className="container">
            <h2 className="section__title tools-section__title">Công cụ tính toán</h2>
            <div className="tools-hub-grid tools-hub-grid--3">
              {toolsCalculators.map((tool) => (
                <Link key={tool.id} to={tool.href} className="tool-card" id={tool.id}>
                  <div className="tool-card__icon" style={{ background: tool.color }}>
                    <ToolIcon name={tool.icon} size={24} />
                  </div>
                  <div className="tool-card__body">
                    <div className="tool-card__title">
                      {tool.title}
                      {tool.badge ? <span className="nav-mega__badge">{tool.badge}</span> : null}
                    </div>
                    <div className="tool-card__desc">Khám phá ngay →</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
