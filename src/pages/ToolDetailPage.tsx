import { Link, useParams } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { ToolIcon } from '../components/ToolIcons'
import {
  GrossNetTool,
  InsuranceLumpTool,
  InterestTool,
  InterviewTool,
  MbtiTool,
  MiTool,
  SalaryLookupTool,
  SavingsTool,
  SkillsTool,
  TaxTool,
  UnemploymentTool,
} from '../components/tools/ToolApps'
import { toolsCalculators, toolsDiscover } from '../data/toolsMenu'
import type { AuthMode } from '../components/AuthModal'

type Props = {
  onOpenAuth: (mode: AuthMode) => void
}

const slugMap: Record<string, string> = {
  mbti: 'mbti',
  mi: 'mi',
  skills: 'skills',
  'phong-van': 'interview',
  interview: 'interview',
  'tinh-luong': 'gross-net',
  'tinh-thue': 'tax',
  'tra-cuu-luong': 'salary',
  'lai-kep': 'interest',
  bhtn: 'unemployment',
  bhxh: 'insurance',
  'tiet-kiem': 'savings',
}

const blurbs: Record<string, string> = {
  'gross-net': 'Quy đổi Gross → Net theo biểu thuế TNCN 5 bậc áp dụng từ 2026.',
  tax: 'Ước tính thuế thu nhập cá nhân từ lương Gross (chuẩn TopCV 2026).',
  interest: 'Mô phỏng lãi kép theo gốc ban đầu, đóng góp hàng tháng và lãi suất kỳ vọng.',
  unemployment: 'Ước tính mức hưởng BHTN hàng tháng và số tháng được nhận.',
  insurance: 'Ước tính BHXH một lần theo lương bình quân và số năm đóng.',
  savings: 'Tính số tiền cần gửi mỗi tháng để đạt mục tiêu tiết kiệm.',
  salary: 'Tra cứu khung lương thị trường theo vị trí và thành phố.',
  mbti: '12 câu hỏi nhanh giúp xác định nhóm tính cách MBTI và gợi ý nghề nghiệp.',
  mi: 'Đánh giá 8 loại hình trí tuệ theo thuyết Multiple Intelligences.',
  skills: 'Tự chấm điểm kỹ năng mềm / cứng phổ biến cho hồ sơ xin việc.',
  interview: 'Ngân hàng câu hỏi phỏng vấn kèm gợi ý trả lời theo khung STAR.',
}

export default function ToolDetailPage({ onOpenAuth }: Props) {
  const { toolSlug = '' } = useParams()
  const toolId = slugMap[toolSlug] || toolSlug
  const tool =
    [...toolsDiscover, ...toolsCalculators].find((t) => t.id === toolId) ||
    toolsCalculators[0]

  const body = (() => {
    switch (toolId) {
      case 'gross-net':
        return <GrossNetTool />
      case 'tax':
        return <TaxTool />
      case 'interest':
        return <InterestTool />
      case 'unemployment':
        return <UnemploymentTool />
      case 'insurance':
        return <InsuranceLumpTool />
      case 'savings':
        return <SavingsTool />
      case 'salary':
        return <SalaryLookupTool />
      case 'mbti':
        return <MbtiTool />
      case 'mi':
        return <MiTool />
      case 'skills':
        return <SkillsTool />
      case 'interview':
        return <InterviewTool />
      default:
        return <GrossNetTool />
    }
  })()

  return (
    <>
      <Header onOpenAuth={onOpenAuth} />
      <main className="tool-detail">
        <div className="container">
          <div className="tool-detail__crumb">
            <Link to="/cong-cu">Công cụ</Link>
            <span>/</span>
            <span>{tool.title}</span>
          </div>

          <div className="tool-detail__head">
            <div className="tool-card__icon" style={{ background: tool.color }}>
              <ToolIcon name={tool.icon} size={28} />
            </div>
            <div>
              <h1>{tool.title}</h1>
              <p>{blurbs[toolId] || 'Công cụ hỗ trợ định hướng nghề nghiệp và tài chính cá nhân.'}</p>
            </div>
          </div>

          {body}
        </div>
      </main>
      <Footer />
    </>
  )
}
