'use client';

import { useState, useCallback } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { KanbanColumn } from './KanbanColumn';
import { TaskCard } from './TaskCard';

const COLUMNS = [
  { id: 'BACKLOG', label: 'Backlog', color: '#94a3b8' },
  { id: 'TODO', label: 'To Do', color: '#6366f1' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: '#f59e0b' },
  { id: 'IN_REVIEW', label: 'In Review', color: '#8b5cf6' },
  { id: 'DONE', label: 'Done', color: '#22c55e' },
];

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  position: number;
  assignee?: { id: string; displayName: string; avatarUrl?: string };
  dueDate?: string;
  labels?: { id: string; name: string; color: string }[];
  _count: { comments: number; subTasks: number };
}

interface KanbanBoardProps {
  projectId: string;
  tasks: Task[];
  onTaskClick: (taskId: string) => void;
  onAddTask: (status: string) => void;
}

export function KanbanBoard({ projectId, tasks: initialTasks, onTaskClick, onAddTask }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const reorderMutation = useMutation({
    mutationFn: (updates: Array<{ id: string; position: number; status: string }>) =>
      apiClient.post(`/tasks/project/${projectId}/reorder`, { updates }),
    onError: () => {
      // Revert on error
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });

  const tasksByStatus = COLUMNS.reduce<Record<string, Task[]>>((acc, col) => {
    acc[col.id] = tasks
      .filter((t) => t.status === col.id)
      .sort((a, b) => a.position - b.position);
    return acc;
  }, {});

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  }, [tasks]);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    // If dropped over a column header
    const targetColumn = COLUMNS.find((c) => c.id === overId);
    if (targetColumn && activeTask.status !== overId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === activeId ? { ...t, status: overId } : t
        )
      );
    }
  }, [tasks]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    setTasks((prev) => {
      const activeIndex = prev.findIndex((t) => t.id === activeId);
      const overIndex = prev.findIndex((t) => t.id === overId);

      if (activeIndex === -1) return prev;

      let newTasks = [...prev];

      // Check if dropping on column
      const targetColumn = COLUMNS.find((c) => c.id === overId);
      if (targetColumn) {
        newTasks[activeIndex] = { ...newTasks[activeIndex], status: overId };
      } else if (overIndex !== -1) {
        newTasks[activeIndex] = { ...newTasks[activeIndex], status: newTasks[overIndex].status };
        newTasks = arrayMove(newTasks, activeIndex, overIndex);
      }

      // Recalculate positions per column
      const updates: Array<{ id: string; position: number; status: string }> = [];
      COLUMNS.forEach((col) => {
        const colTasks = newTasks.filter((t) => t.status === col.id);
        colTasks.forEach((task, idx) => {
          const newPosition = (idx + 1) * 1000;
          if (task.position !== newPosition || task.status !== col.id) {
            updates.push({ id: task.id, position: newPosition, status: col.id });
          }
        });
      });

      if (updates.length > 0) {
        reorderMutation.mutate(updates);
      }

      return newTasks;
    });
  }, [reorderMutation]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto p-4 pb-6">
        {COLUMNS.map((column) => (
          <KanbanColumn
            key={column.id}
            id={column.id}
            label={column.label}
            color={column.color}
            tasks={tasksByStatus[column.id] || []}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <TaskCard
            task={activeTask}
            onClick={() => {}}
            isDragging
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
