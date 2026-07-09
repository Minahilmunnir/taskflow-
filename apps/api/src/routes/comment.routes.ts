import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { sendSuccess } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import { emitToRoom } from '../socket';

const router = Router();

const createCommentSchema = z.object({
  content: z.string().min(1).max(5000),
  parentId: z.string().cuid().optional(),
});

/**
 * POST /api/v1/comments/task/:taskId
 * Add a comment to a task
 */
router.post(
  '/task/:taskId',
  authenticate,
  validate(createCommentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });
      if (!task) throw ApiError.notFound('Task not found');

      const comment = await prisma.comment.create({
        data: {
          content: req.body.content,
          taskId: req.params.taskId,
          authorId: req.user!.id,
          parentId: req.body.parentId,
        },
        include: {
          author: { select: { id: true, displayName: true, avatarUrl: true, username: true } },
        },
      });

      // Activity log
      await prisma.activityLog.create({
        data: {
          taskId: req.params.taskId,
          userId: req.user!.id,
          action: 'comment_added',
          newValue: req.body.content.slice(0, 100),
        },
      });

      emitToRoom(`task:${req.params.taskId}`, 'comment:created', comment);

      sendSuccess(res, comment, 'Comment added', 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/comments/:commentId
 * Edit a comment
 */
router.patch(
  '/:commentId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comment = await prisma.comment.findUnique({
        where: { id: req.params.commentId },
      });
      if (!comment) throw ApiError.notFound('Comment not found');
      if (comment.authorId !== req.user!.id) {
        throw ApiError.forbidden('You can only edit your own comments');
      }

      const updated = await prisma.comment.update({
        where: { id: req.params.commentId },
        data: { content: req.body.content, isEdited: true },
        include: {
          author: { select: { id: true, displayName: true, avatarUrl: true } },
        },
      });

      emitToRoom(`task:${comment.taskId}`, 'comment:updated', updated);
      sendSuccess(res, updated, 'Comment updated');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/v1/comments/:commentId
 * Delete a comment
 */
router.delete(
  '/:commentId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comment = await prisma.comment.findUnique({
        where: { id: req.params.commentId },
      });
      if (!comment) throw ApiError.notFound('Comment not found');
      if (comment.authorId !== req.user!.id) {
        throw ApiError.forbidden('You can only delete your own comments');
      }

      await prisma.comment.delete({ where: { id: req.params.commentId } });
      emitToRoom(`task:${comment.taskId}`, 'comment:deleted', { id: req.params.commentId });
      sendSuccess(res, null, 'Comment deleted');
    } catch (err) {
      next(err);
    }
  }
);

export { router as commentRouter };
