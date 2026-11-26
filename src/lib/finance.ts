/** Finance helpers aligned with TopCV / VN rules (2026 PIT). */

export function parseMoney(raw: string | number) {
  if (typeof raw === 'number') return Math.max(0, raw)
  return Math.max(0, Number(String(raw).replace(/\D/g, '')) || 0)
}

export function formatVnd(n: number) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(n)) + ' đ'
}

export function formatVndShort(n: number) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(n))
}

/** Format tiền khi gõ: 10000000 → 10.000.000 */
export function formatMoneyInput(raw: string | number) {
  const digits = String(raw ?? '').replace(/\D/g, '')
  if (!digits) return ''
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Cap lương đóng BHXH/BHYT ~20 × lương cơ sở (ước tính 2026) */
export const BHXH_SALARY_CAP = 46_800_000
/** Cap lương đóng BHTN ~20 × lương tối thiểu vùng I (ước tính) */
export const BHTN_SALARY_CAP = 46_800_000
export const PERSONAL_RELIEF = 15_500_000
export const DEPENDENT_RELIEF = 6_200_000

/** Biểu thuế TNCN 5 bậc từ 01/01/2026 */
const PIT_BRACKETS_2026 = [
  { max: 10_000_000, rate: 0.05 },
  { max: 30_000_000, rate: 0.1 },
  { max: 60_000_000, rate: 0.2 },
  { max: 100_000_000, rate: 0.3 },
  { max: Infinity, rate: 0.35 },
]

export function calcPit(taxableMonthly: number) {
  let remain = Math.max(0, taxableMonthly)
  let prev = 0
  let tax = 0
  const breakdown: Array<{ band: string; amount: number; rate: number; tax: number }> = []
  for (const b of PIT_BRACKETS_2026) {
    const chunk = Math.min(remain, b.max - prev)
    if (chunk <= 0) break
    const t = chunk * b.rate
    tax += t
    breakdown.push({
      band: prev === 0 ? `Đến ${formatVndShort(b.max)}` : `Trên ${formatVndShort(prev)} – ${b.max === Infinity ? 'trở lên' : formatVndShort(b.max)}`,
      amount: chunk,
      rate: b.rate,
      tax: t,
    })
    remain -= chunk
    prev = b.max
  }
  return { tax, breakdown }
}

export function calcGrossNet(gross: number, dependents: number) {
  const bhxhBase = Math.min(gross, BHXH_SALARY_CAP)
  const bhtnBase = Math.min(gross, BHTN_SALARY_CAP)
  const bhxh = bhxhBase * 0.08
  const bhyt = bhxhBase * 0.015
  const bhtn = bhtnBase * 0.01
  const insurance = bhxh + bhyt + bhtn
  const personal = PERSONAL_RELIEF
  const dependentRelief = Math.max(0, dependents) * DEPENDENT_RELIEF
  const incomeBeforeTax = gross - insurance
  const taxable = Math.max(0, incomeBeforeTax - personal - dependentRelief)
  const { tax, breakdown } = calcPit(taxable)
  const net = gross - insurance - tax
  return {
    bhxh,
    bhyt,
    bhtn,
    insurance,
    incomeBeforeTax,
    personal,
    dependentRelief,
    taxable,
    tax,
    breakdown,
    net,
  }
}

export function calcCompoundInterest(input: {
  principal: number
  monthly: number
  years: number
  annualRatePercent: number
  compoundsPerYear?: number
}) {
  const P = input.principal
  const PMT = input.monthly
  const nYears = Math.max(0, input.years)
  const r = Math.max(0, input.annualRatePercent) / 100
  const m = input.compoundsPerYear ?? 12
  const totalMonths = Math.round(nYears * 12)

  const rows: Array<{ year: number; contributed: number; value: number; interest: number }> = []
  let value = P
  let contributed = P

  for (let month = 1; month <= totalMonths; month += 1) {
    value = value * (1 + r / m) + PMT
    contributed += PMT
    if (month % 12 === 0 || month === totalMonths) {
      const year = Math.ceil(month / 12)
      rows.push({
        year,
        contributed,
        value,
        interest: value - contributed,
      })
    }
  }

  if (totalMonths === 0) {
    rows.push({ year: 0, contributed: P, value: P, interest: 0 })
  }

  const last = rows[rows.length - 1] ?? { year: 0, contributed: P, value: P, interest: 0 }
  return { ...last, rows }
}

export function calcUnemploymentBenefit(avgSalary: number, monthsPaid: number, regionMinWage = 4_960_000) {
  const cappedSalary = Math.min(avgSalary, regionMinWage * 20)
  const monthly = Math.min(cappedSalary * 0.6, regionMinWage * 5)
  // Đủ ≥12 tháng: số tháng hưởng ≈ floor(tháng đóng / 12), tối thiểu 3, tối đa 12
  let months = 0
  if (monthsPaid >= 12) {
    months = Math.min(12, Math.max(3, Math.floor(monthsPaid / 12)))
  }
  return {
    monthly,
    months,
    total: monthly * months,
    cappedSalary,
  }
}

/** BHXH một lần (ước tính): 1.5 × lương bình quân × số năm đóng (trước 2014 khác, đơn giản hoá) */
export function calcSocialInsuranceLumpSum(avgSalary: number, yearsPaid: number) {
  const years = Math.max(0, yearsPaid)
  const factor = years < 1 ? 0 : 1.5
  const amount = avgSalary * factor * years
  return { amount, years, factor }
}

export function calcSavingsPlan(input: {
  target: number
  current: number
  months: number
  annualRatePercent: number
}) {
  const target = input.target
  const current = input.current
  const months = Math.max(1, input.months)
  const r = Math.max(0, input.annualRatePercent) / 100 / 12
  const futureOfCurrent = current * Math.pow(1 + r, months)
  const remain = Math.max(0, target - futureOfCurrent)
  let monthly = 0
  if (remain > 0) {
    if (r === 0) monthly = remain / months
    else monthly = (remain * r) / (Math.pow(1 + r, months) - 1)
  }
  return {
    monthly,
    futureOfCurrent,
    remain,
    months,
  }
}
