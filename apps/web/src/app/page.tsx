import Link from 'next/link';
import { ArrowRight, CheckCircle, Kanban, Users, Zap, Shield, BarChart3, Bell } from 'lucide-react';

const features = [
  {
    icon: Kanban,
    title: 'Kanban Boards',
    description: 'Visualize your workflow with drag-and-drop Kanban boards. Move tasks across columns with real-time sync.',
    color: 'text-indigo-500',
    bg: 'bg-indigo-50 dark:bg-indigo-950',
  },
  {
    icon: Zap,
    title: 'Real-time Collaboration',
    description: 'See changes as they happen. Team members get live updates via WebSocket connections.',
    color: 'text-yellow-500',
    bg: 'bg-yellow-50 dark:bg-yellow-950',
  },
  {
    icon: Users,
    title: 'Team Workspaces',
    description: 'Organize work across multiple workspaces. Invite members, set roles, and control permissions.',
    color: 'text-green-500',
    bg: 'bg-green-50 dark:bg-green-950',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Reports',
    description: 'Track progress with project statistics, completion rates, and overdue task monitoring.',
    color: 'text-blue-500',
    bg: 'bg-blue-50 dark:bg-blue-950',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    description: 'Stay informed with real-time notifications for assignments, comments, and due dates.',
    color: 'text-purple-500',
    bg: 'bg-purple-50 dark:bg-purple-950',
  },
  {
    icon: Shield,
    title: 'Enterprise Security',
    description: 'JWT auth with refresh token rotation, rate limiting, CORS protection, and Helmet security headers.',
    color: 'text-red-500',
    bg: 'bg-red-50 dark:bg-red-950',
  },
];

const techStack = [
  { name: 'Next.js 14', category: 'Frontend' },
  { name: 'TypeScript', category: 'Language' },
  { name: 'Tailwind CSS', category: 'Styling' },
  { name: 'Radix UI', category: 'Components' },
  { name: 'TanStack Query', category: 'Data Fetching' },
  { name: 'Socket.io', category: 'Real-time' },
  { name: 'dnd-kit', category: 'Drag & Drop' },
  { name: 'Zustand', category: 'State' },
  { name: 'Express.js', category: 'Backend' },
  { name: 'Prisma ORM', category: 'Database' },
  { name: 'PostgreSQL', category: 'Database' },
  { name: 'Zod', category: 'Validation' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Kanban className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">TaskFlow</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/auth/login"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="text-sm bg-primary text-primary-foreground px-4 py-2 rounded-md hover:opacity-90 transition-opacity"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container mx-auto py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm px-3 py-1 rounded-full mb-6">
          <Zap className="w-4 h-4" />
          Production-Ready Full Stack Application
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6 max-w-3xl mx-auto">
          Manage Projects with{' '}
          <span className="text-primary">Speed and Clarity</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          TaskFlow is a full-featured project management platform built with modern technologies.
          Kanban boards, real-time collaboration, role-based access, and more.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link
            href="/auth/register"
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Start for Free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/auth/login"
            className="flex items-center gap-2 border border-border px-6 py-3 rounded-lg font-medium hover:bg-accent transition-colors"
          >
            Sign In
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-lg mx-auto mt-16">
          {[
            { value: '15+', label: 'DB Models' },
            { value: '40+', label: 'API Endpoints' },
            { value: '100%', label: 'TypeScript' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl font-bold text-primary">{stat.value}</div>
              <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto py-20">
        <h2 className="text-3xl font-bold text-center mb-4">Everything You Need</h2>
        <p className="text-muted-foreground text-center mb-12 max-w-xl mx-auto">
          Built with production best practices: security, performance, scalability, and developer experience.
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="border border-border rounded-xl p-6 hover:shadow-md transition-shadow"
              >
                <div className={`w-10 h-10 rounded-lg ${feature.bg} flex items-center justify-center mb-4`}>
                  <Icon className={`w-5 h-5 ${feature.color}`} />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech Stack */}
      <section className="container mx-auto py-20 border-t border-border">
        <h2 className="text-3xl font-bold text-center mb-4">Tech Stack</h2>
        <p className="text-muted-foreground text-center mb-12">Modern, battle-tested technologies</p>
        <div className="flex flex-wrap justify-center gap-3">
          {techStack.map((tech) => (
            <div
              key={tech.name}
              className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-full text-sm"
            >
              <span className="font-medium">{tech.name}</span>
              <span className="text-muted-foreground text-xs border-l border-border pl-2">{tech.category}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture highlights */}
      <section className="container mx-auto py-20 border-t border-border">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-6">Production Architecture</h2>
            <ul className="space-y-3">
              {[
                'JWT access + refresh token rotation with httpOnly cookies',
                'Rate limiting per route (global 500/15min, auth 20/15min)',
                'Zod schema validation on all inputs',
                'Prisma ORM with type-safe queries and migrations',
                'Socket.IO rooms for project and task real-time events',
                'Centralized error handling with operational vs fatal errors',
                'Winston structured logging with file rotation in production',
                'Helmet security headers + CORS with origin whitelist',
                'Soft deletes (archiving) for projects and tasks',
                'Activity log tracking all task state changes',
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                  <span className="text-muted-foreground">{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-muted rounded-xl p-6 font-mono text-sm space-y-2">
            <div className="text-muted-foreground">// API Response format</div>
            <div className="text-green-400">{'{'}</div>
            <div className="pl-4 text-blue-400">"success": <span className="text-orange-400">true</span>,</div>
            <div className="pl-4 text-blue-400">"message": <span className="text-green-300">"Tasks retrieved"</span>,</div>
            <div className="pl-4 text-blue-400">"data": <span className="text-orange-400">[...]</span>,</div>
            <div className="pl-4 text-blue-400">"meta": {'{'}</div>
            <div className="pl-8 text-blue-400">"page": <span className="text-orange-400">1</span>,</div>
            <div className="pl-8 text-blue-400">"total": <span className="text-orange-400">42</span>,</div>
            <div className="pl-8 text-blue-400">"totalPages": <span className="text-orange-400">3</span></div>
            <div className="pl-4 text-blue-400">{'}'}</div>
            <div className="text-green-400">{'}'}</div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto py-20 text-center border-t border-border">
        <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
        <p className="text-muted-foreground mb-8">Join thousands of teams using TaskFlow to ship faster.</p>
        <Link
          href="/auth/register"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-lg font-medium text-lg hover:opacity-90 transition-opacity"
        >
          Create Free Account <ArrowRight className="w-5 h-5" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <Kanban className="w-4 h-4 text-white" />
            </div>
            <span>TaskFlow — Task 4: Advanced Production Full Stack App</span>
          </div>
          <div className="flex gap-6">
            <span>Next.js 14 + Express + PostgreSQL</span>
            <span>•</span>
            <span>TypeScript End-to-End</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
