import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { sendSuccess } from '../utils/ApiResponse';
import bcrypt from 'bcryptjs';
import { ApiError } from '../utils/ApiError';

const router = Router();

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain number'),
});

/**
 * GET /api/v1/users/profile
 * Get current user's full profile
 */
router.get(
  '/profile',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          isEmailVerified: true,
          lastActiveAt: true,
          createdAt: true,
          _count: {
            select: {
              assignedTasks: true,
              ownedWorkspaces: true,
            },
          },
        },
      });
      sendSuccess(res, user, 'Profile retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/users/profile
 * Update current user's profile
 */
router.patch(
  '/profile',
  authenticate,
  validate(updateProfileSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data: req.body,
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          updatedAt: true,
        },
      });
      sendSuccess(res, user, 'Profile updated');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/users/change-password
 * Change user password
 */
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { passwordHash: true },
      });

      if (!user?.passwordHash) throw ApiError.badRequest('Cannot change password for OAuth accounts');

      const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
      if (!valid) throw ApiError.badRequest('Current password is incorrect');

      const newHash = await bcrypt.hash(req.body.newPassword, 12);
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { passwordHash: newHash },
      });

      sendSuccess(res, null, 'Password changed successfully');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/users/:username
 * Get public profile of a user
 */
router.get(
  '/:username',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { username: req.params.username },
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          createdAt: true,
        },
      });
      if (!user) throw ApiError.notFound('User not found');
      sendSuccess(res, user, 'User profile retrieved');
    } catch (err) {
      next(err);
    }
  }
);

export { router as userRouter };
