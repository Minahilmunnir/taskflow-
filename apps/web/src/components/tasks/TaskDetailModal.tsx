'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/store/authStore';
import { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import {
  X, Calendar, User, Tag, MessageSquare, Clock,
  ChevronDown, AlertCircle, Loader2, Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'BACKLOG', label: 'Backlog', color: '#94a3b8' },
  { value: 'TODO', label: 'To Do', color: '#6366f1' },
  { value: 'IN_PROGRESS', label: 'In Progress', color: '#f59e0b' },
  { value: 'IN_REVIEW', label: 'In Review', color: '#8b5cf6' },
  { value: 'DONE', label: 'Done', color: '#22c55e' },
  { value: 'CANCELLED', label: 'Cancelled', color: '#ef4444' },
];

const PRIORITY_OPTIONS = [
  { value: 'NONE', label: 'None' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

interface TaskDetailModalProps {
  taskId: string;
  onClose: () => void;
}

export function TaskDetailModal({ taskId, onClose }: TaskDetailModalProps) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const commentRef = useRef<HTMLTextAreaElement>(null);

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => apiClient.get(`/tasks/${taskId}`).then((r) => r.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiClient.patch(`/tasks/${taskId}`, data).then((r) => r.data.data),
    onSuccess: (updated) => {
      queryClient.setQueryData(['task', taskId], updated);
      queryClient.invalidateQueries({ queryKey: ['tasks', updated.projectId] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: (content: string) =>
      apiClient.post(`/comments/task/${taskId}`, { content }).then((r) => r.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      setComment('');
    },
  });

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === task?.status);

  if (isLoading || !task) {
    return (
      <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={onClose}>
        <div className="bg-card rounded-xl p-8" onClick={(e) => e.stopPropagation()}>
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-end md:items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Task details"
    >
      <div
        className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-border">
          <div className="flex-1 pr-4">
            <input
              className="text-lg font-semibold bg-transparent border-none outline-none w-full hover:bg-accent/50 rounded px-1 -ml-1 transition-colors"
              defaultValue={task.title}
              onBlur={(e) => {
                if (e.target.value !== task.title && e.target.value.trim()) {
                  updateMutation.mutate({ title: e.target.value.trim() });
                }
              }}
              aria-label="Task title"
            />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close task details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="grid md:grid-cols-3 gap-0">
            {/* Main content */}
            <div className="md:col-span-2 p-5 space-y-5 border-r border-border">
              {/* Description */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 block">
                  Description
                </label>
                <textarea
                  className="w-full text-sm bg-transparent border border-transparent hover:border-input focus:border-input rounded-lg p-2 outline-none resize-none transition-colors min-h-[80px]"
                  placeholder="Add a description..."
                  defaultValue={task.description || ''}
                  onBlur={(e) => {
                    if (e.target.value !== (task.description || '')) {
                      updateMutation.mutate({ description: e.target.value });
                    }
                  }}
                  aria-label="Task description"
                />
              </div>

              {/* Sub-tasks */}
              {task.subTasks?.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 block">
                    Sub-tasks ({task.subTasks.filter((t: { status: string }) => t.status === 'DONE').length}/{task.subTasks.length})
                  </label>
                  <div className="space-y-1">
                    {task.subTasks.map((sub: { id: string; title: string; status: string }) => (
                      <div key={sub.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={sub.status === 'DONE'}
                          onChange={() =>
                            apiClient.patch(`/tasks/${sub.id}`, {
                              status: sub.status === 'DONE' ? 'TODO' : 'DONE',
                            })
                          }
                          className="rounded"
                        />
                        <span className={sub.status === 'DONE' ? 'line-through text-muted-foreground' : ''}>
                          {sub.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3 block">
                  <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
                  Comments ({task.comments?.length || 0})
                </label>

                <div className="space-y-3 mb-4">
                  {task.comments?.map((comment: {
                    id: string;
                    content: string;
                    isEdited: boolean;
                    createdAt: string;
                    author: { id: string; displayName: string; avatarUrl?: string };
                  }) => (
                    <div key={comment.id} className="flex gap-3">
                      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary shrink-0">
                        {comment.author.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium">{comment.author.displayName}</span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                          </span>
                          {comment.isEdited && (
                            <span className="text-xs text-muted-foreground">(edited)</span>
                          )}
                        </div>
                        <p className="text-sm text-foreground">{comment.content}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add comment */}
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary shrink-0">
                    {user?.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 relative">
                    <textarea
                      ref={commentRef}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Write a comment..."
                      rows={2}
                      className="w-full text-sm border border-input rounded-lg p-2 pr-10 outline-none focus:ring-2 focus:ring-ring resize-none bg-background"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && comment.trim()) {
                          commentMutation.mutate(comment.trim());
                        }
                      }}
                      aria-label="Add comment"
                    />
                    <button
                      onClick={() => comment.trim() && commentMutation.mutate(comment.trim())}
                      disabled={!comment.trim() || commentMutation.isPending}
                      className="absolute right-2 bottom-2 p-1 rounded text-primary hover:bg-primary/10 disabled:opacity-40 transition-colors"
                      aria-label="Submit comment"
                    >
                      {commentMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="p-5 space-y-4 text-sm">
              {/* Status */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">
                  Status
                </label>
                <select
                  value={task.status}
                  onChange={(e) => updateMutation.mutate({ status: e.target.value })}
                  className="w-full border border-input rounded-lg px-2 py-1.5 text-sm bg-background outline-none focus:ring-2 focus:ring-ring"
                  aria-label="Task status"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">
                  Priority
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
                  className="w-full border border-input rounded-lg px-2 py-1.5 text-sm bg-background outline-none focus:ring-2 focus:ring-ring"
                  aria-label="Task priority"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              {/* Assignee */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">
                  <User className="w-3.5 h-3.5 inline mr-1" />
                  Assignee
                </label>
                {task.assignee ? (
                  <div className="flex items-center gap-2 px-2 py-1.5 border border-input rounded-lg">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary">
                      {task.assignee.displayName.charAt(0)}
                    </div>
                    <span className="text-sm">{task.assignee.displayName}</span>
                  </div>
                ) : (
                  <div className="px-2 py-1.5 border border-dashed border-input rounded-lg text-muted-foreground text-xs">
                    Unassigned
                  </div>
                )}
              </div>

              {/* Due date */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">
                  <Calendar className="w-3.5 h-3.5 inline mr-1" />
                  Due Date
                </label>
                <input
                  type="date"
                  defaultValue={task.dueDate ? task.dueDate.split('T')[0] : ''}
                  onChange={(e) =>
                    updateMutation.mutate({ dueDate: e.target.value || null })
                  }
                  className="w-full border border-input rounded-lg px-2 py-1.5 text-sm bg-background outline-none focus:ring-2 focus:ring-ring"
                  aria-label="Due date"
                />
              </div>

              {/* Labels */}
              {task.labels?.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">
                    <Tag className="w-3.5 h-3.5 inline mr-1" />
                    Labels
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {task.labels.map((label: { id: string; name: string; color: string }) => (
                      <span
                        key={label.id}
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: label.color + '25', color: label.color }}
                      >
                        {label.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="pt-3 border-t border-border space-y-1.5 text-xs text-muted-foreground">
                <div>Created by {task.creator?.displayName}</div>
                <div>{format(new Date(task.createdAt), 'MMM d, yyyy')}</div>
                {task.completedAt && (
                  <div>Completed {format(new Date(task.completedAt), 'MMM d, yyyy')}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
