import { Router } from 'express'
import { notFound } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth } from '../../middleware/auth.js'

const router = Router()

router.use(requireAuth)

router.get('/me', async (req, res, next) => {
  try {
    const rows = await prisma.notification.findMany({
      where: { recipientId: req.user!.accountId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    res.json({
      success: true,
      data: {
        unreadCount: rows.filter((n) => n.deliveryStatus === 'Queued').length,
        items: rows.map((n) => ({
          id: n.id,
          eventType: n.eventType,
          channel: n.channel,
          title: n.title,
          body: n.body,
          deliveryStatus: n.deliveryStatus,
          createdAt: n.createdAt,
          unread: n.deliveryStatus === 'Queued',
          refId: n.providerMessageRef,
        })),
      },
    })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id/read', async (req, res, next) => {
  try {
    const row = await prisma.notification.findFirst({
      where: { id: String(req.params.id), recipientId: req.user!.accountId },
    })
    if (!row) throw notFound('Notification not found')

    const updated = await prisma.notification.update({
      where: { id: row.id },
      data: {
        deliveryStatus: 'Sent',
        lastAttemptAt: new Date(),
      },
    })

    res.json({
      success: true,
      data: { id: updated.id, deliveryStatus: updated.deliveryStatus },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/me/read-all', async (req, res, next) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { recipientId: req.user!.accountId, deliveryStatus: 'Queued' },
      data: { deliveryStatus: 'Sent', lastAttemptAt: new Date() },
    })
    res.json({ success: true, data: { updated: result.count } })
  } catch (err) {
    next(err)
  }
})

export default router
