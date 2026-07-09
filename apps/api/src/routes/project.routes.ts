import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { sendSuccess } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';

const router = Router();

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().optional(),
  workspaceId: z.string().cuid(),
});

const updateProjectSchema = createProjectSchema.omit({ workspaceId: true }).partial();

/**
 * GET /api/v1/projects/workspace/:workspaceId
 * Get all projects in a workspace
 */
router.get(
  '/workspace/:workspaceId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { includeArchived } = req.query;
      const projects = await prisma.project.findMany({
        where: {
          workspaceId: req.params.workspaceId,
          isArchived: includeArchived === 'true' ? undefined : false,
        },
        include: {
          _count: { select: { tasks: true, members: true } },
          members: {
            where: { userId: req.user!.id },
            select: { role: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      });
      sendSuccess(res, projects, 'Projects retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/projects
 * Create a new project
 */
router.post(
  '/',
  authenticate,
  validate(createProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, description, color, icon, workspaceId } = req.body;

      // Verify user is workspace member
      const member = await prisma.workspaceMember.findFirst({
        where: { workspaceId, userId: req.user!.id },
      });
      if (!member) throw ApiError.forbidden('You are not a member of this workspace');

      const project = await prisma.project.create({
        data: {
          name,
          description,
          color: color || '#6366f1',
          icon: icon || 'folder',
          workspaceId,
          members: {
            create: { userId: req.user!.id, role: 'OWNER' },
          },
          // Create default labels
          labels: {
            createMany: {
              data: [
                { name: 'Bug', color: '#ef4444' },
                { name: 'Feature', color: '#22c55e' },
                { name: 'Enhancement', color: '#3b82f6' },
                { name: 'Documentation', color: '#a855f7' },
              ],
            },
          },
        },
        include: {
          _count: { select: { tasks: true, members: true } },
          labels: true,
        },
      });

      sendSuccess(res, project, 'Project created', 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/projects/:projectId
 * Get project details
 */
router.get(
  '/:projectId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: req.params.projectId },
        include: {
          workspace: { select: { id: true, name: true, slug: true } },
          members: {
            include: {
              user: {
                select: { id: true, displayName: true, avatarUrl: true, email: true, username: true },
              },
            },
          },
          labels: true,
          _count: { select: { tasks: true } },
        },
      });

      if (!project) throw ApiError.notFound('Project not found');
      sendSuccess(res, project, 'Project retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/projects/:projectId
 * Update a project
 */
router.patch(
  '/:projectId',
  authenticate,
  validate(updateProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await prisma.project.update({
        where: { id: req.params.projectId },
        data: req.body,
        include: {
          _count: { select: { tasks: true, members: true } },
        },
      });
      sendSuccess(res, project, 'Project updated');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/v1/projects/:projectId
 * Archive (soft delete) a project
 */
router.delete(
  '/:projectId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.project.update({
        where: { id: req.params.projectId },
        data: { isArchived: true },
      });
      sendSuccess(res, null, 'Project archived');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/projects/:projectId/stats
 * Get project statistics
 */
router.get(
  '/:projectId/stats',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [tasksByStatus, tasksByPriority, overdueTasks, completionRate] =
        await Promise.all([
          prisma.task.groupBy({
            by: ['status'],
            where: { projectId: req.params.projectId, isArchived: false },
            _count: true,
          }),
          prisma.task.groupBy({
            by: ['priority'],
            where: { projectId: req.params.projectId, isArchived: false },
            _count: true,
          }),
          prisma.task.count({
            where: {
              projectId: req.params.projectId,
              isArchived: false,
              dueDate: { lt: new Date() },
              status: { notIn: ['DONE', 'CANCELLED'] },
            },
          }),
          prisma.task.count({
            where: { projectId: req.params.projectId, status: 'DONE' },
          }),
        ]);

      const totalTasks = tasksByStatus.reduce((sum, s) => sum + s._count, 0);

      sendSuccess(
        res,
        {
          tasksByStatus,
          tasksByPriority,
          overdueTasks,
          totalTasks,
          completionRate: totalTasks > 0 ? Math.round((completionRate / totalTasks) * 100) : 0,
        },
        'Project stats retrieved'
      );
    } catch (err) {
      next(err);
    }
  }
);

export { router as projectRouter };
