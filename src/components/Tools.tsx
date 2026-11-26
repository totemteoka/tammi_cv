import { Link } from 'react-router-dom'
import { ToolIcon } from './ToolIcons'
import type { ToolMenuItem } from '../data/toolsMenu'

const homeTools: Array<{
  title: string
  desc: string
  color: string
  href: string
  icon: ToolMenuItem['icon']
}> = [
  {
    title: 'Trắc nghiệm MBTI',
    desc: 'Khám phá tính cách nghề nghiệp',
    color: '#00B14F',
    href: '/cong-cu/mbti',
    icon: 'mbti',
  },
  {
    title: 'Trắc nghiệm MI',
    desc: 'Đánh giá đa trí tuệ',
    color: '#2EB6F0',
    href: '/cong-cu/mi',
    icon: 'mi',
  },
  {
    title: 'TopCV Skills',
    desc: 'Đánh giá kỹ năng chuyên môn',
    color: '#F0A020',
    href: '/cong-cu/skills',
    icon: 'skills',
  },
  {
    title: 'Tính lương Gross - Net',
    desc: 'Quy đổi lương nhanh chóng',
    color: '#7B5CFF',
    href: '/cong-cu/tinh-luong',
    icon: 'gross',
  },
  {
    title: 'Tính thuế TNCN',
    desc: 'Ước tính thuế thu nhập',
    color: '#E85A4F',
    href: '/cong-cu/tinh-thue',
    icon: 'tax',
  },
  {
    title: 'Tra cứu lương',
    desc: 'Khảo sát mức lương thị trường',
    color: '#1AAA9A',
    href: '/cong-cu/tra-cuu-luong',
    icon: 'salary',
  },
]

export default function Tools() {
  return (
    <section className="section tools-section" id="cong-cu">
      <div className="container">
        <div className="section__header">
          <h2 className="section__title tools-section__title">Công cụ vượt trội!</h2>
          <Link to="/cong-cu" className="section__link">
            Xem tất cả
          </Link>
        </div>
        <div className="tools-grid">
          {homeTools.map((t) => (
            <Link key={t.title} to={t.href} className="tool-card">
              <div className="tool-card__icon" style={{ background: t.color }}>
                <ToolIcon name={t.icon} size={24} />
              </div>
              <div className="tool-card__body">
                <div className="tool-card__title">{t.title}</div>
                <div className="tool-card__desc">{t.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
