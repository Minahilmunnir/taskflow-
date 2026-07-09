'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { X, Loader2 } from 'lucide-react';
import { useEffect } from 'react';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  description: z.string().optional(),
  priority: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('NONE'),
  dueDate: z.string().optional(),
});

type CreateTaskForm = z.infer<typeof schema>;

interface CreateTaskModalProps {
  projectId: string;
  defaultStatus: string;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateTaskModal({ projectId, defaultStatus, onClose, onCreated }: CreateTaskModalProps) {
  const { register, handleSubmit, formState: { errors }, setFocus } = useForm<CreateTaskForm>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'NONE' },
  });

  useEffect(() => {
    setFocus('title');
  }, [setFocus]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const createMutation = useMutation({
    mutationFn: (data: CreateTaskForm) =>
      apiClient.post(`/tasks/project/${projectId}`, {
        ...data,
        status: defaultStatus,
        dueDate: data.dueDate || undefined,
      }),
    onSuccess: onCreated,
  });

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Create new task"
    >
      <div
        className="bg-card border border-border rounded-xl w-full max-w-md shadow-xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-semibold">Create Task</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="p-5 space-y-4"
        >
          {/* Title */}
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium mb-1.5">
              Title <span className="text-destructive">*</span>
            </label>
            <input
              id="task-title"
              {...register('title')}
              placeholder="What needs to be done?"
              className={`w-full px-3 py-2 rounded-lg border bg-background text-sm outline-none focus:ring-2 focus:ring-ring
                ${errors.title ? 'border-destructive' : 'border-input'}`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-desc" className="block text-sm font-medium mb-1.5">
              Description
            </label>
            <textarea
              id="task-desc"
              {...register('description')}
              placeholder="Optional details..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Priority */}
            <div>
              <label htmlFor="task-priority" className="block text-sm font-medium mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                {...register('priority')}
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="NONE">None</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label htmlFor="task-due" className="block text-sm font-medium mb-1.5">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                {...register('dueDate')}
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/60 px-3 py-2 rounded-lg">
            <span>Will be added to:</span>
            <span className="font-medium text-foreground">{defaultStatus.replace('_', ' ')}</span>
          </div>

          {createMutation.isError && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-lg">
              Failed to create task. Please try again.
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-input rounded-lg text-sm hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {createMutation.isPending ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
