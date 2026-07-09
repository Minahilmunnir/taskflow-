import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { sendSuccess } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';

const router = Router();

const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  slug: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
});

const updateWorkspaceSchema = createWorkspaceSchema.partial();

/**
 * GET /api/v1/workspaces
 * Get all workspaces for the current user
 */
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const workspaces = await prisma.workspace.findMany({
        where: {
          members: { some: { userId: req.user!.id } },
        },
        include: {
          owner: { select: { id: true, displayName: true, avatarUrl: true } },
          _count: { select: { members: true, projects: true } },
        },
        orderBy: { createdAt: 'asc' },
      });
      sendSuccess(res, workspaces, 'Workspaces retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/workspaces
 * Create a new workspace
 */
router.post(
  '/',
  authenticate,
  validate(createWorkspaceSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, description, slug } = req.body;

      const existing = await prisma.workspace.findUnique({ where: { slug } });
      if (existing) throw ApiError.conflict('A workspace with this slug already exists');

      const workspace = await prisma.workspace.create({
        data: {
          name,
          description,
          slug,
          ownerId: req.user!.id,
          members: {
            create: { userId: req.user!.id, role: 'OWNER' },
          },
        },
        include: {
          owner: { select: { id: true, displayName: true, avatarUrl: true } },
          _count: { select: { members: true, projects: true } },
        },
      });

      sendSuccess(res, workspace, 'Workspace created', 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/workspaces/:workspaceId
 * Get workspace details
 */
router.get(
  '/:workspaceId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const workspace = await prisma.workspace.findFirst({
        where: {
          id: req.params.workspaceId,
          members: { some: { userId: req.user!.id } },
        },
        include: {
          owner: { select: { id: true, displayName: true, avatarUrl: true } },
          members: {
            include: {
              user: { select: { id: true, displayName: true, avatarUrl: true, email: true, username: true } },
            },
          },
          projects: {
            where: { isArchived: false },
            include: {
              _count: { select: { tasks: true, members: true } },
            },
          },
        },
      });

      if (!workspace) throw ApiError.notFound('Workspace not found');
      sendSuccess(res, workspace, 'Workspace retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/workspaces/:workspaceId
 * Update workspace
 */
router.patch(
  '/:workspaceId',
  authenticate,
  validate(updateWorkspaceSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Verify owner/admin
      const member = await prisma.workspaceMember.findFirst({
        where: {
          workspaceId: req.params.workspaceId,
          userId: req.user!.id,
          role: { in: ['OWNER', 'ADMIN'] },
        },
      });
      if (!member) throw ApiError.forbidden('Only workspace admins can update workspace settings');

      const workspace = await prisma.workspace.update({
        where: { id: req.params.workspaceId },
        data: req.body,
        include: {
          owner: { select: { id: true, displayName: true, avatarUrl: true } },
          _count: { select: { members: true, projects: true } },
        },
      });

      sendSuccess(res, workspace, 'Workspace updated');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/workspaces/:workspaceId/invite
 * Invite a user to workspace
 */
router.post(
  '/:workspaceId/invite',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, role = 'MEMBER' } = req.body;

      // Verify requester is admin+
      const requester = await prisma.workspaceMember.findFirst({
        where: {
          workspaceId: req.params.workspaceId,
          userId: req.user!.id,
          role: { in: ['OWNER', 'ADMIN'] },
        },
      });
      if (!requester) throw ApiError.forbidden('Only workspace admins can invite members');

      // Find target user
      const targetUser = await prisma.user.findUnique({ where: { email } });
      if (!targetUser) throw ApiError.notFound('No user found with this email');

      // Check if already a member
      const existing = await prisma.workspaceMember.findFirst({
        where: { workspaceId: req.params.workspaceId, userId: targetUser.id },
      });
      if (existing) throw ApiError.conflict('User is already a workspace member');

      const member = await prisma.workspaceMember.create({
        data: {
          workspaceId: req.params.workspaceId,
          userId: targetUser.id,
          role: role as 'ADMIN' | 'MEMBER' | 'VIEWER',
        },
        include: {
          user: { select: { id: true, displayName: true, avatarUrl: true, email: true } },
        },
      });

      sendSuccess(res, member, 'User added to workspace', 201);
    } catch (err) {
      next(err);
    }
  }
);

export { router as workspaceRouter };
