import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { sendSuccess, sendPaginated, buildPaginationMeta } from '../utils/ApiResponse';

const router = Router();

/**
 * GET /api/v1/notifications
 * Get paginated notifications for current user
 */
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const pageSize = Math.min(50, parseInt(req.query.pageSize as string) || 20);
      const unreadOnly = req.query.unreadOnly === 'true';

      const where = {
        recipientId: req.user!.id,
        ...(unreadOnly && { isRead: false }),
      };

      const [notifications, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          include: {
            sender: { select: { id: true, displayName: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        prisma.notification.count({ where }),
        prisma.notification.count({
          where: { recipientId: req.user!.id, isRead: false },
        }),
      ]);

      res.json({
        success: true,
        data: notifications,
        meta: {
          ...buildPaginationMeta(total, page, pageSize),
          unreadCount,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/notifications/:notificationId/read
 * Mark a notification as read
 */
router.patch(
  '/:notificationId/read',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.notification.updateMany({
        where: { id: req.params.notificationId, recipientId: req.user!.id },
        data: { isRead: true, readAt: new Date() },
      });
      sendSuccess(res, null, 'Notification marked as read');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/notifications/read-all
 * Mark all notifications as read
 */
router.patch(
  '/read-all',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.notification.updateMany({
        where: { recipientId: req.user!.id, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      sendSuccess(res, null, 'All notifications marked as read');
    } catch (err) {
      next(err);
    }
  }
);

export { router as notificationRouter };
