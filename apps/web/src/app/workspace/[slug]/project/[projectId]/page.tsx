'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/store/authStore';
import { useEffect, useState } from 'react';
import { KanbanBoard } from '@/components/board/KanbanBoard';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { CreateTaskModal } from '@/components/tasks/CreateTaskModal';
import { ArrowLeft, Plus, BarChart3, List, LayoutGrid, Settings } from 'lucide-react';
import Link from 'next/link';

type ViewMode = 'board' | 'list';

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createInStatus, setCreateInStatus] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) router.push('/auth/login');
  }, [isAuthenticated, router]);

  const projectId = params.projectId as string;

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => apiClient.get(`/projects/${projectId}`).then((r) => r.data.data),
    enabled: !!projectId && isAuthenticated,
  });

  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => apiClient.get(`/tasks/project/${projectId}`).then((r) => r.data.data),
    enabled: !!projectId && isAuthenticated,
  });

  const { data: stats } = useQuery({
    queryKey: ['project-stats', projectId],
    queryFn: () => apiClient.get(`/projects/${projectId}/stats`).then((r) => r.data.data),
    enabled: !!projectId && isAuthenticated,
  });

  const tasks = tasksData || [];

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background flex-shrink-0">
        <div className="flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/workspace/${params.slug}`}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            {project && (
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded"
                  style={{ backgroundColor: project.color }}
                />
                <h1 className="font-semibold">{project.name}</h1>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Stats pills */}
            {stats && (
              <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground mr-2">
                <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  {stats.completionRate}% done
                </span>
                {stats.overdueTasks > 0 && (
                  <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                    {stats.overdueTasks} overdue
                  </span>
                )}
              </div>
            )}

            {/* View toggle */}
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('board')}
                className={`p-1.5 transition-colors ${viewMode === 'board' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
                aria-label="Board view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => setCreateInStatus('TODO')}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground text-sm px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {tasksLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard
            projectId={projectId}
            tasks={tasks}
            onTaskClick={(taskId) => setSelectedTaskId(taskId)}
            onAddTask={(status) => setCreateInStatus(status)}
          />
        ) : (
          <div className="p-4 overflow-auto h-full">
            <div className="space-y-2">
              {tasks.map((task: {
                id: string;
                title: string;
                status: string;
                priority: string;
                assignee?: { displayName: string; avatarUrl?: string };
                dueDate?: string;
                _count: { comments: number };
              }) => (
                <button
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className="w-full text-left flex items-center gap-4 p-3 border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{task.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{task.status}</div>
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0">
                    {task.priority !== 'NONE' && task.priority}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Task detail modal */}
      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}

      {/* Create task modal */}
      {createInStatus && (
        <CreateTaskModal
          projectId={projectId}
          defaultStatus={createInStatus}
          onClose={() => setCreateInStatus(null)}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
            setCreateInStatus(null);
          }}
        />
      )}
    </div>
  );
}
