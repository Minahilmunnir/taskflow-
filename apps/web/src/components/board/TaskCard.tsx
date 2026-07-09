'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MessageSquare, Paperclip, AlertCircle, Clock, GitBranch } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import { cn } from '@/lib/utils';

const PRIORITY_CONFIG = {
  URGENT: { color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-950/40', label: 'Urgent' },
  HIGH:   { color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-950/40', label: 'High' },
  MEDIUM: { color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-950/40', label: 'Medium' },
  LOW:    { color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/40', label: 'Low' },
  NONE:   { color: 'text-muted-foreground', bg: '', label: '' },
};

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

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  isDragging?: boolean;
}

export function TaskCard({ task, onClick, isDragging = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priority = PRIORITY_CONFIG[task.priority as keyof typeof PRIORITY_CONFIG] || PRIORITY_CONFIG.NONE;
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = dueDate && isPast(dueDate) && task.status !== 'DONE';
  const isDueToday = dueDate && isToday(dueDate);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        'group bg-card border border-border rounded-lg p-3 cursor-pointer',
        'hover:border-primary/30 hover:shadow-sm transition-all duration-150',
        'select-none',
        (isSortableDragging || isDragging) && 'opacity-50 ring-2 ring-primary shadow-lg',
      )}
      role="button"
      tabIndex={0}
      onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => e.key === 'Enter' && onClick()}
      aria-label={`Task: ${task.title}`}
    >
      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.slice(0, 3).map((label) => (
            <span
              key={label.id}
              className="text-xs px-1.5 py-0.5 rounded-full font-medium"
              style={{ backgroundColor: label.color + '20', color: label.color }}
            >
              {label.name}
            </span>
          ))}
          {task.labels.length > 3 && (
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
              +{task.labels.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Title */}
      <p className="text-sm font-medium leading-snug line-clamp-2 mb-2">{task.title}</p>

      {/* Priority badge */}
      {task.priority !== 'NONE' && (
        <div className={cn('inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded mb-2', priority.bg, priority.color)}>
          <AlertCircle className="w-3 h-3" />
          {priority.label}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          {/* Comments */}
          {task._count.comments > 0 && (
            <span className="flex items-center gap-1 text-xs">
              <MessageSquare className="w-3 h-3" />
              {task._count.comments}
            </span>
          )}

          {/* Sub-tasks */}
          {task._count.subTasks > 0 && (
            <span className="flex items-center gap-1 text-xs">
              <GitBranch className="w-3 h-3" />
              {task._count.subTasks}
            </span>
          )}

          {/* Due date */}
          {dueDate && (
            <span
              className={cn(
                'flex items-center gap-1 text-xs',
                isOverdue ? 'text-red-500' : isDueToday ? 'text-orange-500' : 'text-muted-foreground'
              )}
            >
              <Clock className="w-3 h-3" />
              {format(dueDate, 'MMM d')}
            </span>
          )}
        </div>

        {/* Assignee avatar */}
        {task.assignee && (
          <div
            className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary overflow-hidden"
            title={task.assignee.displayName}
          >
            {task.assignee.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={task.assignee.avatarUrl}
                alt={task.assignee.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              task.assignee.displayName.charAt(0).toUpperCase()
            )}
          </div>
        )}
      </div>
    </div>
  );
}
