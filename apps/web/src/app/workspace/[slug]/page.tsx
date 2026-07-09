'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/apiClient';
import { useAuthStore } from '../../../store/authStore';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Plus, Folder, Users, BarChart3,
  X, Loader2, ChevronRight, FolderKanban,
  LayoutDashboard, CheckCircle2, Bell, LogOut, Settings,
} from 'lucide-react';

interface ProjectItem {
  id: string;
  name: string;
  description?: string;
  color: string;
  _count: { tasks: number };
}

interface WorkspaceDetail {
  projects: ProjectItem[];
  members: Array<{ id: string }>;
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
        <svg className="w-[18px] h-[18px] text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <span className="font-bold text-gray-900 text-[15px] tracking-tight">TaskFlow</span>
    </div>
  );
}

function NewProjectModal({ workspaceId, onClose, onCreated }: { workspaceId: string; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [error, setError] = useState('');
  const colors = ['#6366f1','#8b5cf6','#06b6d4','#22c55e','#f59e0b','#ef4444','#f97316','#ec4899'];

  const mutation = useMutation({
    mutationFn: (data: { name: string; description?: string; color: string; workspaceId: string }) =>
      apiClient.post('/projects', data).then((r: { data: { data: ProjectItem } }) => r.data.data),
    onSuccess: () => { onCreated(); onClose(); },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'Failed to create project');
    },
  });

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">New Project</h2>
            <p className="text-sm text-gray-500 mt-0.5">Add a project to this workspace</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Project Name *</label>
            <input
              autoFocus value={name} onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Website Redesign"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              rows={2}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Project Color</label>
            <div className="flex gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-lg transition-all ${color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 font-medium">Cancel</button>
            <button
              onClick={() => mutation.mutate({ name, description: description || undefined, color, workspaceId })}
              disabled={!name.trim() || mutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {mutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create Project
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, user, clearAuth } = useAuthStore();
  const [showNewProject, setShowNewProject] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) router.push('/auth/login');
  }, [isAuthenticated, router]);

  const { data: workspacesData } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => apiClient.get('/workspaces').then((r: { data: { data: Array<{ id: string; slug: string; name: string }> } }) => r.data.data),
    enabled: isAuthenticated,
  });

  const workspace = workspacesData?.find((ws: { slug: string }) => ws.slug === params.slug);

  const { data: workspaceDetail, isLoading } = useQuery({
    queryKey: ['workspace', workspace?.id],
    queryFn: () => apiClient.get(`/workspaces/${workspace!.id}`).then((r: { data: { data: WorkspaceDetail } }) => r.data.data),
    enabled: !!workspace?.id,
  });

  const projects: ProjectItem[] = workspaceDetail?.projects || [];

  const handleLogout = async () => {
    try { await apiClient.post('/auth/logout'); } catch { /* ignore */ }
    clearAuth();
    router.push('/auth/login');
  };

  if (!isAuthenticated || !user) return null;

  const initials = user.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="flex h-screen bg-[#F8F9FC] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col h-full shrink-0">
        <div className="px-5 py-4 border-b border-gray-100">
          <Logo />
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-0.5">
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">Main</div>
          <Link href="/dashboard" className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors">
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors">
            <CheckCircle2 className="w-4 h-4" />
            My Tasks
          </button>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors">
            <Bell className="w-4 h-4" />
            Notifications
          </button>

          <div className="pt-4">
            <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">
              {workspace?.name || 'Workspace'}
            </div>
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-indigo-50 text-indigo-700 text-sm font-medium">
              <FolderKanban className="w-4 h-4" />
              Projects
            </button>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors">
            <Users className="w-4 h-4" />
            Members ({workspaceDetail?.members?.length || 0})
          </button>
          <button
            onClick={() => setShowNewProject(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors">
            <Settings className="w-4 h-4" />
            Settings
          </button>
          </div>
        </nav>

        <div className="border-t border-gray-100 p-3">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-gray-50">
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 truncate">{user.displayName}</div>
            </div>
            <button onClick={handleLogout} className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-100 px-6 h-14 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="h-5 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                {workspace?.name?.charAt(0) || 'W'}
              </div>
              <span className="text-[15px] font-semibold text-gray-900">{workspace?.name || 'Loading...'}</span>
            </div>
          </div>
          <button
            onClick={() => setShowNewProject(true)}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            New Project
          </button>
        </header>

        <main className="flex-1 overflow-y-auto scrollbar-thin p-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: 'Projects', value: projects.length, icon: Folder, color: 'text-indigo-500', bg: 'bg-indigo-50' },
              { label: 'Members', value: workspaceDetail?.members?.length || 0, icon: Users, color: 'text-green-500', bg: 'bg-green-50' },
              { label: 'Total Tasks', value: projects.reduce((s: number, p: ProjectItem) => s + (p._count?.tasks || 0), 0), icon: BarChart3, color: 'text-blue-500', bg: 'bg-blue-50' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${s.color}`} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{s.value}</div>
                    <div className="text-xs text-gray-500 font-medium">{s.label}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Projects */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Projects</h3>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              </div>
            ) : projects.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FolderKanban className="w-6 h-6 text-gray-400" />
                </div>
                <h4 className="font-semibold text-gray-700 mb-1">No projects yet</h4>
                <p className="text-sm text-gray-400 mb-5">Create your first project to start tracking work.</p>
                <button
                  onClick={() => setShowNewProject(true)}
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Create Project
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/workspace/${params.slug}/project/${project.id}`}
                    className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: project.color + '20' }}>
                        <Folder className="w-5 h-5" style={{ color: project.color }} />
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all mt-1" />
                    </div>
                    <h4 className="font-semibold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">{project.name}</h4>
                    {project.description && (
                      <p className="text-xs text-gray-500 mb-3 line-clamp-2 leading-relaxed">{project.description}</p>
                    )}
                    <div className="pt-3 border-t border-gray-100">
                      <span className="text-xs text-gray-400">{project._count?.tasks || 0} tasks</span>
                    </div>
                  </Link>
                ))}
                <button
                  onClick={() => setShowNewProject(true)}
                  className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-5 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all duration-200 flex flex-col items-center justify-center gap-2 min-h-[140px] text-gray-400 hover:text-indigo-500"
                >
                  <Plus className="w-6 h-6" />
                  <span className="text-sm font-medium">New Project</span>
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {showNewProject && workspace && (
        <NewProjectModal
          workspaceId={workspace.id}
          onClose={() => setShowNewProject(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ['workspace', workspace.id] })}
        />
      )}
    </div>
  );
}
