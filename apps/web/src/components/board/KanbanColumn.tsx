'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { TaskCard } from './TaskCard';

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

interface KanbanColumnProps {
  id: string;
  label: string;
  color: string;
  tasks: Task[];
  onTaskClick: (taskId: string) => void;
  onAddTask: (status: string) => void;
}

export function KanbanColumn({ id, label, color, tasks, onTaskClick, onAddTask }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="flex flex-col w-72 flex-shrink-0">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-sm font-medium">{label}</span>
          <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(id)}
          className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          aria-label={`Add task to ${label}`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Tasks container */}
      <div
        ref={setNodeRef}
        className={`flex-1 min-h-24 rounded-xl p-2 space-y-2 transition-colors overflow-y-auto scrollbar-thin
          ${isOver ? 'bg-primary/5 ring-2 ring-primary/20' : 'bg-muted/40'}`}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task.id)}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-16 text-xs text-muted-foreground">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}
