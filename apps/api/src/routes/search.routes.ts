import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { sendSuccess } from '../utils/ApiResponse';

const router = Router();

/**
 * GET /api/v1/search?q=query&workspaceId=xxx
 * Global search across tasks, projects, and users
 */
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.query.q as string)?.trim();
      const workspaceId = req.query.workspaceId as string;

      if (!query || query.length < 2) {
        sendSuccess(res, { tasks: [], projects: [], users: [] }, 'Search results');
        return;
      }

      // MySQL LIKE is case-insensitive by default — no mode needed
      const searchFilter = {
        contains: query,
      };

      const [tasks, projects, users] = await Promise.all([
        prisma.task.findMany({
          where: {
            OR: [{ title: searchFilter }, { description: searchFilter }],
            isArchived: false,
            ...(workspaceId && {
              project: { workspaceId },
            }),
          },
          include: {
            project: { select: { id: true, name: true, color: true } },
            assignee: { select: { id: true, displayName: true, avatarUrl: true } },
          },
          take: 10,
          orderBy: { updatedAt: 'desc' },
        }),

        prisma.project.findMany({
          where: {
            OR: [{ name: searchFilter }, { description: searchFilter }],
            isArchived: false,
            ...(workspaceId && { workspaceId }),
          },
          include: {
            _count: { select: { tasks: true } },
          },
          take: 5,
        }),

        prisma.user.findMany({
          where: {
            OR: [
              { displayName: searchFilter },
              { username: searchFilter },
              { email: searchFilter },
            ],
            isActive: true,
          },
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            email: true,
          },
          take: 5,
        }),
      ]);

      sendSuccess(res, { tasks, projects, users }, 'Search results');
    } catch (err) {
      next(err);
    }
  }
);

export { router as searchRouter };
