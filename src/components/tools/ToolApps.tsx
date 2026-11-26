import { useMemo, useState, type ChangeEvent } from 'react'
import {
  calcCompoundInterest,
  calcGrossNet,
  calcSavingsPlan,
  calcSocialInsuranceLumpSum,
  calcUnemploymentBenefit,
  formatMoneyInput,
  formatVnd,
  parseMoney,
} from '../../lib/finance'
import {
  interviewBank,
  mbtiProfiles,
  mbtiQuestions,
  miLabels,
  miQuestions,
  salaryMarket,
  skillItems,
} from '../../data/toolContent'

function ResultRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`tool-result-row${strong ? ' tool-result-row--net' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function MoneyInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
}) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(formatMoneyInput(e.target.value))
  }

  return (
    <input
      value={value}
      onChange={handleChange}
      inputMode="numeric"
      placeholder={placeholder}
      autoComplete="off"
    />
  )
}

export function GrossNetTool() {
  const [gross, setGross] = useState(() => formatMoneyInput('20000000'))
  const [dependents, setDependents] = useState('0')
  const result = useMemo(
    () => calcGrossNet(parseMoney(gross), Math.max(0, Number(dependents) || 0)),
    [gross, dependents],
  )

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Lương Gross (VND/tháng)
          <MoneyInput value={gross} onChange={setGross} placeholder="20.000.000" />
        </label>
        <label className="tool-field">
          Số người phụ thuộc
          <input value={dependents} onChange={(e) => setDependents(e.target.value.replace(/\D/g, ''))} inputMode="numeric" />
        </label>
        <p className="tool-note">Áp dụng biểu thuế TNCN 5 bậc & giảm trừ gia cảnh theo quy định từ 2026.</p>
      </form>
      <div className="tool-panel tool-panel--result is-ready">
        <h2>Kết quả ước tính</h2>
        <ResultRow label="BHXH (8%)" value={formatVnd(result.bhxh)} />
        <ResultRow label="BHYT (1.5%)" value={formatVnd(result.bhyt)} />
        <ResultRow label="BHTN (1%)" value={formatVnd(result.bhtn)} />
        <ResultRow label="Thu nhập trước thuế" value={formatVnd(result.incomeBeforeTax)} />
        <ResultRow label="Giảm trừ bản thân" value={formatVnd(result.personal)} />
        <ResultRow label="Giảm trừ phụ thuộc" value={formatVnd(result.dependentRelief)} />
        <ResultRow label="Thu nhập chịu thuế" value={formatVnd(result.taxable)} />
        <ResultRow label="Thuế TNCN" value={formatVnd(result.tax)} />
        <ResultRow label="Lương Net" value={formatVnd(result.net)} strong />
      </div>
    </div>
  )
}

export function TaxTool() {
  return <GrossNetTool />
}

export function InterestTool() {
  const [principal, setPrincipal] = useState(() => formatMoneyInput('100000000'))
  const [monthly, setMonthly] = useState(() => formatMoneyInput('3000000'))
  const [years, setYears] = useState('10')
  const [rate, setRate] = useState('7')
  const result = useMemo(
    () =>
      calcCompoundInterest({
        principal: parseMoney(principal),
        monthly: parseMoney(monthly),
        years: Number(years) || 0,
        annualRatePercent: Number(rate) || 0,
      }),
    [principal, monthly, years, rate],
  )

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Số tiền gốc ban đầu (VNĐ)
          <MoneyInput value={principal} onChange={setPrincipal} placeholder="100.000.000" />
        </label>
        <label className="tool-field">
          Số tiền gửi mỗi tháng (VNĐ)
          <MoneyInput value={monthly} onChange={setMonthly} placeholder="3.000.000" />
        </label>
        <label className="tool-field">
          Thời gian gửi (năm)
          <input value={years} onChange={(e) => setYears(e.target.value)} />
        </label>
        <label className="tool-field">
          Lãi suất (%/năm)
          <input value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
      </form>
      <div className="tool-panel">
        <h2>Kết quả trong {result.year} năm</h2>
        <ResultRow label="Tổng tiền gốc đã đóng" value={formatVnd(result.contributed)} />
        <ResultRow label="Tiền lãi ước tính" value={formatVnd(result.interest)} />
        <ResultRow label="Giá trị tương lai" value={formatVnd(result.value)} strong />
        <div className="tool-table-wrap">
          <table className="tool-table">
            <thead>
              <tr>
                <th>Năm</th>
                <th>Tiền gốc</th>
                <th>Giá trị</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{formatVnd(r.contributed)}</td>
                  <td>{formatVnd(r.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function UnemploymentTool() {
  const [salary, setSalary] = useState(() => formatMoneyInput('15000000'))
  const [months, setMonths] = useState('36')
  const [region, setRegion] = useState('4960000')
  const result = useMemo(
    () =>
      calcUnemploymentBenefit(parseMoney(salary), Number(months) || 0, parseMoney(region)),
    [salary, months, region],
  )

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Bình quân lương đóng BHTN 6 tháng gần nhất
          <MoneyInput value={salary} onChange={setSalary} placeholder="15.000.000" />
        </label>
        <label className="tool-field">
          Số tháng đã đóng BHTN (chưa hưởng)
          <input value={months} onChange={(e) => setMonths(e.target.value)} />
        </label>
        <label className="tool-field">
          Lương tối thiểu vùng đang áp dụng
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="4960000">Vùng I — 4.960.000</option>
            <option value="4410000">Vùng II — 4.410.000</option>
            <option value="3860000">Vùng III — 3.860.000</option>
            <option value="3450000">Vùng IV — 3.450.000</option>
          </select>
        </label>
      </form>
      <div className="tool-panel">
        <h2>Mức hưởng ước tính</h2>
        {result.months <= 0 ? (
          <p className="tool-note">Cần đóng tối thiểu 12 tháng BHTN để đủ điều kiện hưởng.</p>
        ) : (
          <>
            <ResultRow label="Mức hưởng / tháng (60%)" value={formatVnd(result.monthly)} />
            <ResultRow label="Số tháng được hưởng" value={`${result.months} tháng`} />
            <ResultRow label="Tổng trợ cấp" value={formatVnd(result.total)} strong />
          </>
        )}
      </div>
    </div>
  )
}

export function InsuranceLumpTool() {
  const [salary, setSalary] = useState(() => formatMoneyInput('12000000'))
  const [years, setYears] = useState('5')
  const result = useMemo(
    () => calcSocialInsuranceLumpSum(parseMoney(salary), Number(years) || 0),
    [salary, years],
  )

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Mức bình quân tiền lương tháng đóng BHXH
          <MoneyInput value={salary} onChange={setSalary} placeholder="12.000.000" />
        </label>
        <label className="tool-field">
          Thời gian đóng BHXH (năm)
          <input value={years} onChange={(e) => setYears(e.target.value)} />
        </label>
        <p className="tool-note">Ước tính đơn giản: 1,5 × lương bình quân × số năm đóng (tham khảo phổ biến).</p>
      </form>
      <div className="tool-panel">
        <h2>Kết quả ước tính</h2>
        <ResultRow label="Hệ số" value={`${result.factor}`} />
        <ResultRow label="Số năm đóng" value={`${result.years} năm`} />
        <ResultRow label="BHXH một lần" value={formatVnd(result.amount)} strong />
      </div>
    </div>
  )
}

export function SavingsTool() {
  const [target, setTarget] = useState(() => formatMoneyInput('500000000'))
  const [current, setCurrent] = useState(() => formatMoneyInput('50000000'))
  const [months, setMonths] = useState('36')
  const [rate, setRate] = useState('6')
  const result = useMemo(
    () =>
      calcSavingsPlan({
        target: parseMoney(target),
        current: parseMoney(current),
        months: Number(months) || 1,
        annualRatePercent: Number(rate) || 0,
      }),
    [target, current, months, rate],
  )

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Mục tiêu tiết kiệm (VNĐ)
          <MoneyInput value={target} onChange={setTarget} placeholder="500.000.000" />
        </label>
        <label className="tool-field">
          Số tiền hiện có
          <MoneyInput value={current} onChange={setCurrent} placeholder="50.000.000" />
        </label>
        <label className="tool-field">
          Thời gian (tháng)
          <input value={months} onChange={(e) => setMonths(e.target.value)} />
        </label>
        <label className="tool-field">
          Lãi suất kỳ vọng (%/năm)
          <input value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
      </form>
      <div className="tool-panel">
        <h2>Kế hoạch gợi ý</h2>
        <ResultRow label="Giá trị tương lai của tiền hiện có" value={formatVnd(result.futureOfCurrent)} />
        <ResultRow label="Cần tích lũy thêm" value={formatVnd(result.remain)} />
        <ResultRow label="Gửi mỗi tháng" value={formatVnd(result.monthly)} strong />
      </div>
    </div>
  )
}

export function SalaryLookupTool() {
  const roles = [...new Set(salaryMarket.map((s) => s.role))]
  const cities = [...new Set(salaryMarket.map((s) => s.city))]
  const [role, setRole] = useState(roles[0])
  const [city, setCity] = useState(cities[0])
  const rows = salaryMarket.filter((s) => s.role === role && s.city === city)

  return (
    <div className="tool-detail__grid">
      <form className="tool-panel" onSubmit={(e) => e.preventDefault()}>
        <label className="tool-field">
          Vị trí
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="tool-field">
          Địa điểm
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <p className="tool-note">Số liệu tham khảo thị trường (triệu VNĐ/tháng), cập nhật mang tính định hướng.</p>
      </form>
      <div className="tool-panel">
        <h2>Mức lương tham khảo</h2>
        {rows.length === 0 ? (
          <p className="tool-note">Chưa có dữ liệu cho bộ lọc này.</p>
        ) : (
          <table className="tool-table">
            <thead>
              <tr>
                <th>Junior</th>
                <th>Middle</th>
                <th>Senior</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.role}-${r.city}`}>
                  <td>{r.junior} tr</td>
                  <td>{r.mid} tr</td>
                  <td>{r.senior} tr</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export function MbtiTool() {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const step = Object.keys(answers).length
  const current = mbtiQuestions[Math.min(step, mbtiQuestions.length - 1)]

  const result = useMemo(() => {
    const score: Record<string, number> = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 }
    Object.values(answers).forEach((v) => {
      score[v] = (score[v] || 0) + 1
    })
    const type =
      (score.E >= score.I ? 'E' : 'I') +
      (score.S >= score.N ? 'S' : 'N') +
      (score.T >= score.F ? 'T' : 'F') +
      (score.J >= score.P ? 'J' : 'P')
    return { type, profile: mbtiProfiles[type] || mbtiProfiles.INTJ, score }
  }, [answers])

  if (done) {
    return (
      <div className="tool-panel">
        <h2>
          Nhóm tính cách của bạn: <span className="tool-accent">{result.type}</span> — {result.profile.name}
        </h2>
        <p>{result.profile.summary}</p>
        <h3>Gợi ý nghề nghiệp</h3>
        <ul className="tool-list">
          {result.profile.careers.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => {
            setAnswers({})
            setDone(false)
          }}
        >
          Làm lại bài test
        </button>
      </div>
    )
  }

  return (
    <div className="tool-panel">
      <div className="tool-progress">
        Câu {Math.min(step + 1, mbtiQuestions.length)}/{mbtiQuestions.length}
      </div>
      <h2 className="tool-q">{current.text}</h2>
      <div className="tool-options">
        {current.options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className="tool-option"
            onClick={() => {
              const next = { ...answers, [current.id]: opt.value }
              setAnswers(next)
              if (Object.keys(next).length >= mbtiQuestions.length) setDone(true)
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function MiTool() {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  const step = Object.keys(answers).length
  const current = miQuestions[Math.min(step, miQuestions.length - 1)]

  const ranking = useMemo(() => {
    const scores: Record<string, number> = {}
    miQuestions.forEach((q) => {
      const v = Number(answers[q.id] || 0)
      if (!q.dim) return
      scores[q.dim] = (scores[q.dim] || 0) + v
    })
    return Object.entries(scores)
      .map(([k, v]) => ({ key: k, score: v, ...(miLabels[k] || { name: k, tip: '' }) }))
      .sort((a, b) => b.score - a.score)
  }, [answers])

  if (done) {
    return (
      <div className="tool-panel">
        <h2>Kết quả đa trí tuệ (MI)</h2>
        <div className="tool-bars">
          {ranking.map((r) => (
            <div key={r.key} className="tool-bar">
              <div className="tool-bar__top">
                <strong>{r.name}</strong>
                <span>{r.score}/4</span>
              </div>
              <div className="tool-bar__track">
                <div className="tool-bar__fill" style={{ width: `${(r.score / 4) * 100}%` }} />
              </div>
              <div className="tool-bar__tip">{r.tip}</div>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn--outline" onClick={() => { setAnswers({}); setDone(false) }}>
          Làm lại
        </button>
      </div>
    )
  }

  return (
    <div className="tool-panel">
      <div className="tool-progress">
        Câu {Math.min(step + 1, miQuestions.length)}/{miQuestions.length}
      </div>
      <h2 className="tool-q">{current.text}</h2>
      <div className="tool-options">
        {current.options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            className="tool-option"
            onClick={() => {
              const next = { ...answers, [current.id]: opt.value }
              setAnswers(next)
              if (Object.keys(next).length >= miQuestions.length) setDone(true)
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SkillsTool() {
  const [scores, setScores] = useState<Record<string, number>>(
    () => Object.fromEntries(skillItems.map((s) => [s.id, 3])),
  )
  const avg = useMemo(() => {
    const vals = Object.values(scores)
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }, [scores])

  return (
    <div className="tool-detail__grid">
      <div className="tool-panel">
        <h2>Tự đánh giá kỹ năng (1–5)</h2>
        {skillItems.map((s) => (
          <label key={s.id} className="tool-field tool-field--row">
            <span>{s.label}</span>
            <input
              type="range"
              min={1}
              max={5}
              value={scores[s.id]}
              onChange={(e) => setScores((prev) => ({ ...prev, [s.id]: Number(e.target.value) }))}
            />
            <strong>{scores[s.id]}</strong>
          </label>
        ))}
      </div>
      <div className="tool-panel">
        <h2>Tổng quan TopCV Skills</h2>
        <ResultRow label="Điểm trung bình" value={avg.toFixed(1) + ' / 5'} strong />
        <ul className="tool-list">
          {skillItems
            .slice()
            .sort((a, b) => scores[b.id] - scores[a.id])
            .map((s) => (
              <li key={s.id}>
                {s.label}: <strong>{scores[s.id]}/5</strong>
              </li>
            ))}
        </ul>
        <p className="tool-note">
          {avg >= 4
            ? 'Hồ sơ kỹ năng khá vững — hãy bổ sung minh chứng dự án vào CV.'
            : avg >= 3
              ? 'Nên ưu tiên 2–3 kỹ năng thấp nhất để cải thiện trong 90 ngày tới.'
              : 'Hãy bắt đầu với lộ trình học tập ngắn và cập nhật CV thường xuyên.'}
        </p>
      </div>
    </div>
  )
}

export function InterviewTool() {
  const [open, setOpen] = useState<string | null>(interviewBank[0]?.items[0]?.q ?? null)

  return (
    <div className="tool-panel">
      <h2>Bộ câu hỏi phỏng vấn thường gặp</h2>
      {interviewBank.map((cat) => (
        <div key={cat.category} className="tool-interview-cat">
          <h3>{cat.category}</h3>
          {cat.items.map((item) => {
            const active = open === item.q
            return (
              <div key={item.q} className={`tool-faq${active ? ' is-open' : ''}`}>
                <button type="button" className="tool-faq__q" onClick={() => setOpen(active ? null : item.q)}>
                  {item.q}
                </button>
                {active ? <div className="tool-faq__a">{item.a}</div> : null}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
