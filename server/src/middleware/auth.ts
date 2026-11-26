import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { badRequest, forbidden, unauthorized } from '../lib/errors.js'
import { prisma } from '../lib/prisma.js'
import type { AccountType } from '@prisma/client'

export type AuthUser = {
  accountId: string
  accountType: AccountType
  phone: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      employerId?: string
      membershipRole?: string
    }
  }
}

type JwtPayload = {
  sub: string
  accountType: AccountType
  phone: string
}

export function signToken(user: AuthUser) {
  return jwt.sign(
    { sub: user.accountId, accountType: user.accountType, phone: user.phone } satisfies JwtPayload,
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
  )
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next()
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as JwtPayload
    req.user = {
      accountId: payload.sub,
      accountType: payload.accountType,
      phone: payload.phone,
    }
  } catch {
    // ignore invalid token for optional auth
  }
  next()
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next(unauthorized())
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as JwtPayload
    req.user = {
      accountId: payload.sub,
      accountType: payload.accountType,
      phone: payload.phone,
    }
    next()
  } catch {
    next(unauthorized('Invalid or expired token'))
  }
}

export function requireAccountType(...types: AccountType[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized())
    if (!types.includes(req.user.accountType)) {
      return next(forbidden(`Requires account type: ${types.join('|')}`))
    }
    next()
  }
}

export async function requireEmployerContext(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.user || req.user.accountType !== 'Employer') {
      return next(forbidden('Employer account required'))
    }

    let employerId = String(req.headers['x-employer-id'] ?? '').trim()

    // Fallback: single-tenant MVP — dùng membership Active đầu tiên nếu client quên header
    let membership = employerId
      ? await prisma.employerMembership.findFirst({
          where: {
            employerId,
            employerAccountId: req.user.accountId,
            membershipStatus: 'Active',
          },
        })
      : null

    if (!membership) {
      membership = await prisma.employerMembership.findFirst({
        where: {
          employerAccountId: req.user.accountId,
          membershipStatus: 'Active',
        },
        orderBy: { createdAt: 'asc' },
      })
      if (membership) employerId = membership.employerId
    }

    if (!membership || !employerId) {
      return next(
        badRequest(
          'Chưa có doanh nghiệp gắn với tài khoản — hãy đăng ký công ty (register-employer) trước khi đăng tin',
        ),
      )
    }

    req.employerId = employerId
    req.membershipRole = membership.role
    next()
  } catch (err) {
    next(err)
  }
}
