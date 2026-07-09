'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import {
  LayoutDashboard, FolderKanban, Plus, Search, Bell,
  LogOut, ChevronRight, X, Loader2, CheckCircle2,
  Clock, TrendingUp, Users, Settings, Hash, User,
} from 'lucide-react';
import Link from 'next/link';

interface WorkspaceItem {
  id: string;
  name: string;
  description?: string;
  slug: string;
  _count: { projects: number; members: number };
}

interface SearchResult {
  tasks: Array<{ id: string; title: string; status: string; project: { name: string; color: string } }>;
  projects: Array<{ id: string; name: string }>;
  users: Array<{ id: string; displayName: string }>;
}

// ─── Notifications Panel ──────────────────────────────────────────────────────
function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiClient.get('/notifications').then((r: { data: { data: unknown } }) => r.data.data),
  });
  const notifications = (data as Array<{ id: string; title: string; message: string; isRead: boolean; createdAt: string }>) || [];

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute right-4 top-14 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 text-gray-400"><X className="w-3.5 h-3.5" /></button>
        </div>
        <div className="max-h-80 overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-indigo-500" /></div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No notifications yet</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 ${!n.isRead ? 'bg-indigo-50/40' : ''}`}>
                <div className="text-sm font-medium text-gray-800">{n.title}</div>
                <div className="text-xs text-gray-500 mt-0.5">{n.message}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Profile Panel ────────────────────────────────────────────────────────────
function ProfilePanel({ onClose, onLogout }: { onClose: () => void; onLogout: () => void }) {
  const { user } = useAuthStore();
  const initials = user?.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute right-4 top-14 w-64 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-4 bg-gradient-to-br from-indigo-50 to-violet-50 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold">{initials}</div>
            <div>
              <div className="font-semibold text-gray-900 text-sm">{user?.displayName}</div>
              <div className="text-xs text-gray-500">{user?.email}</div>
            </div>
          </div>
        </div>
        <div className="p-2">
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
            <User className="w-4 h-4 text-gray-400" /> View Profile
          </button>
          <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
            <Settings className="w-4 h-4 text-gray-400" /> Settings
          </button>
          <div className="border-t border-gray-100 mt-1 pt-1">
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Logo ─────────────────────────────────────────────────────────────────────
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

// ─── New Workspace Modal ───────────────────────────────────────────────────────
function NewWorkspaceModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: { name: string; slug: string; description?: string }) =>
      apiClient.post('/workspaces', data).then((r: { data: { data: WorkspaceItem } }) => r.data.data),
    onSuccess: () => { onCreated(); onClose(); },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'Failed to create workspace');
    },
  });

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">New Workspace</h2>
            <p className="text-sm text-gray-500 mt-0.5">Create a shared space for your team</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
            <X className="w-4 h-4" />
          </button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Workspace Name *</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Engineering Team"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">URL Slug *</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">/</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="engineering-team"
                className="w-full pl-7 pr-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this workspace for?"
              rows={2}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 font-medium">
              Cancel
            </button>
            <button
              onClick={() => mutation.mutate({ name, slug, description: description || undefined })}
              disabled={!name.trim() || !slug.trim() || mutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {mutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, clearAuth } = useAuthStore();
  const [showNewWorkspace, setShowNewWorkspace] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [activeNav, setActiveNav] = useState('dashboard');
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) router.push('/auth/login');
  }, [isAuthenticated, router]);

  const { data: workspacesData, isLoading } = useQuery({
    queryKey: ['workspaces'],
    queryFn: () => apiClient.get('/workspaces').then((r: { data: { data: WorkspaceItem[] } }) => r.data.data),
    enabled: isAuthenticated,
  });

  const { data: searchData } = useQuery({
    queryKey: ['search', searchQuery],
    queryFn: () => apiClient.get(`/search?q=${encodeURIComponent(searchQuery)}`).then((r: { data: { data: SearchResult } }) => r.data.data),
    enabled: searchQuery.length >= 2,
    staleTime: 0,
  });

  const workspaces: Array<{ id: string; name: string; description?: string; slug: string; _count: { projects: number; members: number } }> = workspacesData || [];

  const handleLogout = async () => {
    try { await apiClient.post('/auth/logout'); } catch { /* ignore */ }
    clearAuth();
    router.push('/auth/login');
  };

  if (!isAuthenticated || !user) return null;

  const initials = user.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="flex h-screen bg-[#F8F9FC] overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col h-full shrink-0">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-gray-100">
          <Logo />
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-0.5">
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">Main</div>

          <button
            onClick={() => setActiveNav('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeNav === 'dashboard' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>

          <button
            onClick={() => setActiveNav('projects')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${activeNav === 'projects' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <FolderKanban className="w-4 h-4" />
            Projects
          </button>

          <button
            onClick={() => setActiveNav('tasks')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${activeNav === 'tasks' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <CheckCircle2 className="w-4 h-4" />
            My Tasks
          </button>

          <button
            onClick={() => { setShowNotifications(true); setShowProfile(false); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors"
          >
            <Bell className="w-4 h-4" />
            Notifications
          </button>

          {/* Workspaces section */}
          <div className="pt-4">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Workspaces</span>
              <button
                onClick={() => setShowNewWorkspace(true)}
                className="p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                title="New Workspace"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspace/${ws.slug}`}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm transition-colors"
              >
                <div className="w-5 h-5 rounded bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-bold shrink-0">
                  {ws.name.charAt(0).toUpperCase()}
                </div>
                <span className="truncate">{ws.name}</span>
                <ChevronRight className="w-3 h-3 ml-auto text-gray-300 shrink-0" />
              </Link>
            ))}

            {workspaces.length === 0 && !isLoading && (
              <button
                onClick={() => setShowNewWorkspace(true)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:bg-gray-50 text-xs transition-colors border border-dashed border-gray-200 mt-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Create first workspace
              </button>
            )}
          </div>
        </nav>

        {/* User section */}
        <div className="border-t border-gray-100 p-3">
          <button
            onClick={() => { setShowProfile(true); setShowNotifications(false); }}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 truncate">{user.displayName}</div>
              <div className="text-xs text-gray-400 truncate">{user.email}</div>
            </div>
            <LogOut
              onClick={(e) => { e.stopPropagation(); handleLogout(); }}
              className="w-3.5 h-3.5 text-gray-300 hover:text-red-400 transition-colors shrink-0"
            />
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-6 h-14 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-[15px] font-semibold text-gray-900">Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, projects..."
                className="w-56 pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-all"
              />
              {searchQuery.length >= 2 && searchData && (
                <div className="absolute top-9 right-0 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  {searchData.tasks?.length > 0 && (
                    <div>
                      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
                        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Tasks</span>
                      </div>
                      {searchData.tasks.map((t: { id: string; title: string; status: string; project: { name: string; color: string } }) => (
                        <div key={t.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 cursor-pointer border-b border-gray-50">
                          <Hash className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                          <div>
                            <div className="text-sm font-medium text-gray-800">{t.title}</div>
                            <div className="text-xs text-gray-400">{t.project?.name} · {t.status}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {searchData.projects?.length > 0 && (
                    <div>
                      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
                        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Projects</span>
                      </div>
                      {searchData.projects.map((p: { id: string; name: string }) => (
                        <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 cursor-pointer">
                          <FolderKanban className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                          <span className="text-sm text-gray-800">{p.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {!searchData.tasks?.length && !searchData.projects?.length && (
                    <div className="px-4 py-6 text-center text-sm text-gray-400">No results for &ldquo;{searchQuery}&rdquo;</div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => { setShowNotifications(true); setShowProfile(false); }}
              className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </button>

            <button
              onClick={() => { setShowProfile(true); setShowNotifications(false); }}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin p-6">
          {/* Greeting */}
          <div className="mb-7">
            <h2 className="text-xl font-bold text-gray-900">
              Good morning, {user.displayName.split(' ')[0]} 👋
            </h2>
            <p className="text-gray-500 text-sm mt-1">Here&apos;s an overview of your work today.</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'My Tasks', value: '—', icon: CheckCircle2, color: 'text-indigo-500', bg: 'bg-indigo-50', border: 'border-indigo-100' },
              { label: 'Due Today', value: '—', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' },
              { label: 'In Progress', value: '—', icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-100' },
              { label: 'Team Members', value: workspaces.reduce((s, w) => s + (w._count?.members || 0), 0), icon: Users, color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-100' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className={`bg-white border ${stat.border} rounded-2xl p-5`}>
                  <div className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mb-4`}>
                    <Icon className={`w-4.5 h-4.5 ${stat.color} w-[18px] h-[18px]`} />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5 font-medium">{stat.label}</div>
                </div>
              );
            })}
          </div>

          {/* Workspaces */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Workspaces</h3>
              <button
                onClick={() => setShowNewWorkspace(true)}
                className="flex items-center gap-1.5 text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                New Workspace
              </button>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              </div>
            ) : workspaces.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FolderKanban className="w-6 h-6 text-gray-400" />
                </div>
                <h4 className="font-semibold text-gray-700 mb-1">No workspaces yet</h4>
                <p className="text-sm text-gray-400 mb-5">Create a workspace to start managing your projects and tasks.</p>
                <button
                  onClick={() => setShowNewWorkspace(true)}
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Workspace
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {workspaces.map((ws) => (
                  <Link
                    key={ws.id}
                    href={`/workspace/${ws.slug}`}
                    className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-base">
                        {ws.name.charAt(0).toUpperCase()}
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all mt-1" />
                    </div>
                    <h4 className="font-semibold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">{ws.name}</h4>
                    {ws.description && (
                      <p className="text-xs text-gray-500 mb-3 line-clamp-2 leading-relaxed">{ws.description}</p>
                    )}
                    <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <FolderKanban className="w-3 h-3" />
                        {ws._count.projects} projects
                      </span>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {ws._count.members} members
                      </span>
                    </div>
                  </Link>
                ))}

                {/* Add workspace card */}
                <button
                  onClick={() => setShowNewWorkspace(true)}
                  className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-5 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all duration-200 flex flex-col items-center justify-center gap-2 min-h-[140px] text-gray-400 hover:text-indigo-500"
                >
                  <Plus className="w-6 h-6" />
                  <span className="text-sm font-medium">New Workspace</span>
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {showNewWorkspace && (
        <NewWorkspaceModal
          onClose={() => setShowNewWorkspace(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ['workspaces'] })}
        />
      )}

      {showNotifications && (
        <NotificationsPanel onClose={() => setShowNotifications(false)} />
      )}

      {showProfile && (
        <ProfilePanel
          onClose={() => setShowProfile(false)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}
