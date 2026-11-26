/** Normalize VN phone numbers to E.164 (+84...). */
export function normalizePhone(input: string): string {
  const trimmed = input.trim()
  const digits = trimmed.replace(/[^\d+]/g, '')
  if (digits.startsWith('+84')) {
    return `+${digits.replace(/\D/g, '')}`
  }
  if (digits.startsWith('84') && digits.length >= 10) {
    return `+${digits.replace(/\D/g, '')}`
  }
  if (digits.startsWith('0') && digits.length >= 9) {
    return `+84${digits.slice(1)}`
  }
  const onlyDigits = digits.replace(/\D/g, '')
  if (/^\d{9,10}$/.test(onlyDigits)) {
    return `+84${onlyDigits}`
  }
  return digits.startsWith('+') ? `+${digits.replace(/\D/g, '')}` : `+${onlyDigits}`
}
