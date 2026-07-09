import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { TaskService } from '../services/task.service';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { sendSuccess } from '../utils/ApiResponse';
import { TaskStatus, TaskPriority } from '@prisma/client';

const router = Router();
const taskService = new TaskService();

const createTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().cuid().optional(),
  dueDate: z.coerce.date().optional(),
  startDate: z.coerce.date().optional(),
  estimatedHours: z.number().positive().optional(),
  parentId: z.string().cuid().optional(),
  labelIds: z.array(z.string().cuid()).optional(),
});

const updateTaskSchema = createTaskSchema.partial().extend({
  position: z.number().optional(),
});

const reorderSchema = z.object({
  updates: z.array(
    z.object({
      id: z.string().cuid(),
      position: z.number(),
      status: z.nativeEnum(TaskStatus),
    })
  ),
});

/**
 * GET /api/v1/tasks/project/:projectId
 * Get all tasks for a project with optional filters
 */
router.get(
  '/project/:projectId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status, priority, assigneeId, search } = req.query;
      const tasks = await taskService.getProjectTasks(req.params.projectId, {
        status: status ? (status as string).split(',') as TaskStatus[] : undefined,
        priority: priority ? (priority as string).split(',') as TaskPriority[] : undefined,
        assigneeId: assigneeId as string | undefined,
        search: search as string | undefined,
      });
      sendSuccess(res, tasks, 'Tasks retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/tasks/project/:projectId
 * Create a new task in a project
 */
router.post(
  '/project/:projectId',
  authenticate,
  validate(createTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await taskService.createTask(
        req.params.projectId,
        req.user!.id,
        req.body
      );
      sendSuccess(res, task, 'Task created', 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/tasks/:taskId
 * Get a single task with full details
 */
router.get(
  '/:taskId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await taskService.getTaskById(req.params.taskId);
      sendSuccess(res, task, 'Task retrieved');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/tasks/:taskId
 * Update a task
 */
router.patch(
  '/:taskId',
  authenticate,
  validate(updateTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const task = await taskService.updateTask(
        req.params.taskId,
        req.user!.id,
        req.body
      );
      sendSuccess(res, task, 'Task updated');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/v1/tasks/:taskId
 * Delete a task
 */
router.delete(
  '/:taskId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await taskService.deleteTask(req.params.taskId, req.user!.id);
      sendSuccess(res, null, 'Task deleted');
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/tasks/project/:projectId/reorder
 * Reorder tasks (drag and drop)
 */
router.post(
  '/project/:projectId/reorder',
  authenticate,
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await taskService.reorderTasks(req.params.projectId, req.body.updates);
      sendSuccess(res, null, 'Tasks reordered');
    } catch (err) {
      next(err);
    }
  }
);

export { router as taskRouter };
