import { TaskStatus, TaskPriority, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { ApiError } from '../utils/ApiError';
import { emitToRoom } from '../socket';

export interface CreateTaskDto {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  dueDate?: Date;
  startDate?: Date;
  estimatedHours?: number;
  parentId?: string;
  labelIds?: string[];
}

export interface UpdateTaskDto extends Partial<CreateTaskDto> {
  position?: number;
  completedAt?: Date | null;
}

export interface TaskFilters {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  assigneeId?: string;
  labelIds?: string[];
  dueDateBefore?: Date;
  dueDateAfter?: Date;
  search?: string;
  isArchived?: boolean;
}

export class TaskService {
  async createTask(projectId: string, creatorId: string, dto: CreateTaskDto) {
    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) throw ApiError.notFound('Project not found');

    // Calculate position (append to end of column)
    const lastTask = await prisma.task.findFirst({
      where: { projectId, status: dto.status || 'TODO' },
      orderBy: { position: 'desc' },
    });
    const position = lastTask ? lastTask.position + 1000 : 1000;

    const task = await prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status || 'TODO',
        priority: dto.priority || 'NONE',
        position,
        projectId,
        creatorId,
        assigneeId: dto.assigneeId,
        dueDate: dto.dueDate,
        startDate: dto.startDate,
        estimatedHours: dto.estimatedHours,
        parentId: dto.parentId,
        labels: dto.labelIds
          ? { connect: dto.labelIds.map((id) => ({ id })) }
          : undefined,
      },
      include: this.taskIncludes(),
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        taskId: task.id,
        userId: creatorId,
        action: 'task_created',
        newValue: task.title,
      },
    });

    // Real-time broadcast
    emitToRoom(`project:${projectId}`, 'task:created', task);

    return task;
  }

  async getProjectTasks(projectId: string, filters: TaskFilters = {}) {
    const where: Record<string, unknown> = {
      projectId,
      isArchived: filters.isArchived ?? false,
      ...(filters.status?.length && { status: { in: filters.status } }),
      ...(filters.priority?.length && { priority: { in: filters.priority } }),
      ...(filters.assigneeId && { assigneeId: filters.assigneeId }),
      ...(filters.dueDateBefore && { dueDate: { lte: filters.dueDateBefore } }),
      ...(filters.dueDateAfter && { dueDate: { gte: filters.dueDateAfter } }),
      ...(filters.search && {
        OR: [
          // MySQL LIKE is case-insensitive by default
          { title: { contains: filters.search } },
          { description: { contains: filters.search } },
        ],
      }),
      ...(filters.labelIds?.length && {
        labels: { some: { id: { in: filters.labelIds } } },
      }),
    };

    return prisma.task.findMany({
      where,
      include: this.taskIncludes(),
      orderBy: [{ status: 'asc' }, { position: 'asc' }],
    });
  }

  async getTaskById(taskId: string) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        ...this.taskIncludes(),
        comments: {
          include: {
            author: {
              select: { id: true, displayName: true, avatarUrl: true, username: true },
            },
            replies: {
              include: {
                author: {
                  select: { id: true, displayName: true, avatarUrl: true, username: true },
                },
              },
            },
          },
          where: { parentId: null },
          orderBy: { createdAt: 'asc' },
        },
        activityLogs: {
          include: {
            user: {
              select: { id: true, displayName: true, avatarUrl: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        subTasks: {
          include: {
            assignee: {
              select: { id: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    if (!task) throw ApiError.notFound('Task not found');
    return task;
  }

  async updateTask(taskId: string, userId: string, dto: UpdateTaskDto) {
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw ApiError.notFound('Task not found');

    const updates: Record<string, unknown> = {};
    const activityEntries: Array<{
      action: string;
      oldValue?: string;
      newValue?: string;
    }> = [];

    // Track changes for activity log
    if (dto.status !== undefined && dto.status !== task.status) {
      activityEntries.push({
        action: 'status_changed',
        oldValue: task.status,
        newValue: dto.status,
      });
      updates.status = dto.status;
      if (dto.status === 'DONE') {
        updates.completedAt = new Date();
      } else if (task.status === 'DONE') {
        updates.completedAt = null;
      }
    }

    if (dto.assigneeId !== undefined && dto.assigneeId !== task.assigneeId) {
      activityEntries.push({
        action: 'assignee_changed',
        oldValue: task.assigneeId || 'unassigned',
        newValue: dto.assigneeId || 'unassigned',
      });
      updates.assigneeId = dto.assigneeId || null;
    }

    if (dto.priority !== undefined && dto.priority !== task.priority) {
      activityEntries.push({
        action: 'priority_changed',
        oldValue: task.priority,
        newValue: dto.priority,
      });
      updates.priority = dto.priority;
    }

    if (dto.title !== undefined) updates.title = dto.title;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.dueDate !== undefined) updates.dueDate = dto.dueDate;
    if (dto.startDate !== undefined) updates.startDate = dto.startDate;
    if (dto.estimatedHours !== undefined) updates.estimatedHours = dto.estimatedHours;
    if (dto.position !== undefined) updates.position = dto.position;

    const updatedTask = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data: {
          ...updates,
          ...(dto.labelIds !== undefined && {
            labels: {
              set: dto.labelIds.map((id) => ({ id })),
            },
          }),
        },
        include: this.taskIncludes(),
      });

      // Bulk create activity logs
      if (activityEntries.length > 0) {
        await tx.activityLog.createMany({
          data: activityEntries.map((entry) => ({
            taskId,
            userId,
            ...entry,
          })),
        });
      }

      return updated;
    });

    // Real-time broadcast
    emitToRoom(`project:${task.projectId}`, 'task:updated', updatedTask);

    return updatedTask;
  }

  async deleteTask(taskId: string, userId: string) {
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw ApiError.notFound('Task not found');

    await prisma.task.delete({ where: { id: taskId } });

    emitToRoom(`project:${task.projectId}`, 'task:deleted', { id: taskId });
  }

  async reorderTasks(
    projectId: string,
    updates: Array<{ id: string; position: number; status: TaskStatus }>
  ) {
    await prisma.$transaction(
      updates.map(({ id, position, status }) =>
        prisma.task.update({
          where: { id },
          data: { position, status },
        })
      )
    );

    emitToRoom(`project:${projectId}`, 'tasks:reordered', { projectId, updates });
  }

  private taskIncludes() {
    return {
      assignee: {
        select: { id: true, displayName: true, avatarUrl: true, username: true },
      },
      creator: {
        select: { id: true, displayName: true, avatarUrl: true, username: true },
      },
      labels: true,
      attachments: true,
      _count: {
        select: { comments: true, subTasks: true },
      },
    };
  }
}
