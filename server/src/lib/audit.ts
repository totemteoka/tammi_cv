import { prisma } from './prisma.js'

export async function writeAudit(input: {
  actorAccountId: string
  actionCode: string
  objectRef: string
  outcome: string
  tenantId?: string
  metadata?: Record<string, unknown>
}) {
  return prisma.auditEvent.create({
    data: {
      actorAccountId: input.actorAccountId,
      actionCode: input.actionCode,
      objectRef: input.objectRef,
      outcome: input.outcome,
      tenantId: input.tenantId,
      metadata: JSON.stringify(input.metadata ?? {}),
    },
  })
}
