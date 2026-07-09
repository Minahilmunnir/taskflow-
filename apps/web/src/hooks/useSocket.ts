'use client';

import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket, connectSocket, joinProjectRoom, leaveProjectRoom } from '@/lib/socket';

/**
 * Subscribe to real-time task events for a project.
 * Automatically invalidates React Query cache on changes.
 */
export function useProjectSocket(projectId: string) {
  const queryClient = useQueryClient();

  const invalidateTasks = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
  }, [queryClient, projectId]);

  useEffect(() => {
    if (!projectId) return;

    connectSocket();
    joinProjectRoom(projectId);

    const socket = getSocket();

    socket.on('task:created', invalidateTasks);
    socket.on('task:updated', invalidateTasks);
    socket.on('task:deleted', invalidateTasks);
    socket.on('tasks:reordered', invalidateTasks);

    return () => {
      leaveProjectRoom(projectId);
      socket.off('task:created', invalidateTasks);
      socket.off('task:updated', invalidateTasks);
      socket.off('task:deleted', invalidateTasks);
      socket.off('tasks:reordered', invalidateTasks);
    };
  }, [projectId, invalidateTasks]);
}

/**
 * Subscribe to real-time comment events for a task.
 */
export function useTaskSocket(taskId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!taskId) return;

    const socket = getSocket();

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
    };

    socket.on('comment:created', invalidate);
    socket.on('comment:updated', invalidate);
    socket.on('comment:deleted', invalidate);

    return () => {
      socket.off('comment:created', invalidate);
      socket.off('comment:updated', invalidate);
      socket.off('comment:deleted', invalidate);
    };
  }, [taskId, queryClient]);
}
