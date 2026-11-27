import 'dotenv/config'
import { z } from 'zod'

/** Strip BOM + wrapping quotes (common .env / PowerShell pitfalls). */
function cleanEnvString(v: string) {
  return v.replace(/^\uFEFF/, '').trim().replace(/^["']|["']$/g, '').trim()
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1).transform(cleanEnvString),
  JWT_SECRET: z.string().min(8).transform(cleanEnvString),
  JWT_EXPIRES_IN: z.string().default('7d').transform(cleanEnvString),
  /**
   * Comma-separated exact origins (scheme+host+port, NO path).
   * Example: http://164.68.110.85:8080,http://localhost:5173
   * Use `*` to reflect any request Origin (credentials still work via cors origin:true).
   */
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:5174')
    .transform(cleanEnvString),
  OTP_DEV_CODE: z.string().default('123456').transform(cleanEnvString),
  /** Demo / no-SMS: always issue OTP_DEV_CODE (ignore random production OTP). */
  OTP_FIXED: z
    .string()
    .optional()
    .transform((v) => v === '1' || v?.toLowerCase() === 'true'),
})

export const env = envSchema.parse(process.env)
