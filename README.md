# TaskFlow — Production Full Stack Application

> **Task 4 (Advanced): Production Level Full Stack App**  
> A complete, scalable, portfolio-ready project management platform built with modern best practices.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Security](#security)
- [Real-time Events](#real-time-events)
- [Deployment](#deployment)

---

## Overview

TaskFlow is a production-grade project management platform inspired by Linear and Jira. It demonstrates:

- **Full-stack TypeScript** from database schema to UI components
- **RESTful API design** with proper HTTP semantics and standardized responses
- **Real-time collaboration** via Socket.IO
- **Drag-and-drop Kanban boards** with optimistic updates
- **JWT authentication** with refresh token rotation
- **Role-based access control** at workspace and project level
- **Production deployment** with Docker and multi-stage builds

---

## Tech Stack

### Backend (`apps/api`)
| Technology | Purpose |
|---|---|
| **Node.js + Express** | HTTP server and routing |
| **TypeScript** | Type safety throughout |
| **Prisma ORM** | Type-safe database access and migrations |
| **MySQL** | Primary relational database |
| **Socket.IO** | WebSocket real-time events |
| **Zod** | Runtime schema validation |
| **bcryptjs** | Password hashing (12 rounds) |
| **jsonwebtoken** | JWT access + refresh tokens |
| **Winston** | Structured logging |
| **Helmet** | Security HTTP headers |
| **express-rate-limit** | Route-level rate limiting |
| **Jest** | Unit and integration testing |

### Frontend (`apps/web`)
| Technology | Purpose |
|---|---|
| **Next.js 14** | React framework (App Router) |
| **TypeScript** | Type safety |
| **Tailwind CSS** | Utility-first styling |
| **Radix UI** | Accessible headless components |
| **TanStack Query v5** | Server state management + caching |
| **Zustand** | Client state (auth, toasts) |
| **dnd-kit** | Accessible drag-and-drop |
| **React Hook Form + Zod** | Form validation |
| **Framer Motion** | Animations |
| **Socket.IO Client** | Real-time subscriptions |
| **Axios** | HTTP client with interceptors |
| **date-fns** | Date formatting |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Client (Browser)                    │
│  Next.js 14 App Router  │  Zustand  │  TanStack Query   │
│  Socket.IO Client       │  dnd-kit  │  React Hook Form  │
└────────────────┬────────────────────┬────────────────────┘
                 │  REST API          │  WebSocket
                 ▼                    ▼
┌─────────────────────────────────────────────────────────┐
│                   API Server (Express)                   │
│  Routes → Services → Prisma → PostgreSQL                │
│  Socket.IO Server (rooms: project:id, task:id, user:id) │
│  Middleware: auth, rate-limit, validate, helmet, cors    │
└────────────────────────────┬────────────────────────────┘
                              │
                 ┌────────────▼───────────┐
                 │      PostgreSQL         │
                 │   (15 Prisma models)    │
                 └────────────────────────┘
```

### Key Design Decisions

1. **Monorepo structure** — shared context, easy refactoring, single install
2. **Service layer** — business logic isolated from route handlers for testability
3. **Soft deletes** — projects and tasks are archived, not destroyed
4. **Position-based ordering** — float positions (LexoRank-style) for efficient drag reorder
5. **Refresh token rotation** — every refresh issues a new token and revokes the old one
6. **Standardized API responses** — consistent `{ success, message, data, meta }` envelope
7. **Activity log** — all task state changes recorded for audit trail

---

## Features

### Authentication
- Register with email/password validation
- Login with bcrypt verification
- JWT access tokens (15m) + refresh tokens (7d, httpOnly cookie)
- Token rotation on refresh
- Logout single device or all devices
- Rate limiting on auth routes (20 req/15min)

### Workspaces
- Create and manage multiple workspaces
- Invite members by email
- Role-based access: Owner → Admin → Member → Viewer
- Workspace-level project grouping

### Projects
- Create projects with custom color and icon
- Default label set (Bug, Feature, Enhancement, Documentation) on creation
- Project statistics (tasks by status, completion rate, overdue count)
- Soft archive instead of hard delete

### Tasks
- Full CRUD with all fields (title, description, status, priority, dates, hours)
- Assign to workspace members
- Parent/child sub-task relationships
- Label tagging (multi-label)
- File attachments (schema ready)
- Drag-and-drop reorder within and across columns
- Real-time sync across all connected clients

### Comments
- Threaded replies
- Edit/delete own comments
- Real-time broadcast to task room

### Notifications
- Paginated notification feed
- Mark single or all as read
- Unread count in response meta

### Search
- Global search across tasks, projects, users
- Workspace-scoped filtering
- Case-insensitive partial match

### Real-time
- Socket.IO with JWT authentication middleware
- Rooms: `project:{id}` for task events, `task:{id}` for comments, `user:{id}` for notifications
- Typing indicators for comments

---

## Project Structure

```
Task4/
├── apps/
│   ├── api/                        # Express API
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # 15 models, full relations
│   │   │   └── seed.ts             # Demo data (3 users, 2 projects, tasks, comments)
│   │   └── src/
│   │       ├── index.ts            # Server bootstrap
│   │       ├── app.ts              # Express app (middleware, routes)
│   │       ├── socket/             # Socket.IO server + room management
│   │       ├── routes/             # Route handlers (thin, delegates to services)
│   │       │   ├── auth.routes.ts
│   │       │   ├── task.routes.ts
│   │       │   ├── project.routes.ts
│   │       │   ├── workspace.routes.ts
│   │       │   ├── comment.routes.ts
│   │       │   ├── notification.routes.ts
│   │       │   ├── search.routes.ts
│   │       │   └── user.routes.ts
│   │       ├── services/           # Business logic layer
│   │       │   ├── auth.service.ts
│   │       │   └── task.service.ts
│   │       ├── middleware/
│   │       │   ├── authenticate.ts # JWT verification
│   │       │   ├── validate.ts     # Zod schema middleware
│   │       │   ├── errorHandler.ts # Centralized error handling
│   │       │   └── notFound.ts
│   │       ├── utils/
│   │       │   ├── jwt.ts          # Sign/verify tokens
│   │       │   ├── ApiError.ts     # Custom error class
│   │       │   ├── ApiResponse.ts  # Standardized responses
│   │       │   └── logger.ts       # Winston logger
│   │       ├── lib/
│   │       │   └── prisma.ts       # Prisma singleton
│   │       └── tests/
│   │           └── auth.test.ts
│   │
│   └── web/                        # Next.js 14 frontend
│       └── src/
│           ├── app/                # App Router pages
│           │   ├── page.tsx                    # Landing page
│           │   ├── layout.tsx                  # Root layout
│           │   ├── globals.css                 # Tailwind + CSS variables
│           │   ├── auth/
│           │   │   ├── login/page.tsx
│           │   │   └── register/page.tsx
│           │   ├── dashboard/page.tsx
│           │   └── workspace/[slug]/
│           │       ├── page.tsx
│           │       └── project/[projectId]/page.tsx
│           ├── components/
│           │   ├── board/
│           │   │   ├── KanbanBoard.tsx   # dnd-kit DndContext
│           │   │   ├── KanbanColumn.tsx  # Droppable column
│           │   │   └── TaskCard.tsx      # Sortable task card
│           │   ├── tasks/
│           │   │   ├── TaskDetailModal.tsx
│           │   │   └── CreateTaskModal.tsx
│           │   ├── providers/
│           │   │   └── Providers.tsx    # QueryClientProvider
│           │   └── ui/
│           │       └── Toaster.tsx
│           ├── store/
│           │   ├── authStore.ts    # Zustand + persist
│           │   └── toastStore.ts
│           ├── lib/
│           │   ├── apiClient.ts    # Axios + refresh interceptor
│           │   ├── socket.ts       # Socket.IO client
│           │   └── utils.ts        # cn(), getInitials(), etc.
│           └── hooks/
│               └── useSocket.ts    # Project & task real-time hooks
│
├── docker-compose.yml              # postgres + api + web
├── package.json                    # Workspace root
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ (or Docker)

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment

```bash
# API
cp apps/api/.env.example apps/api/.env

# Web
cp apps/web/.env.local.example apps/web/.env.local
```

Edit `apps/api/.env` with your MySQL credentials:
```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/taskflow_db"
JWT_ACCESS_SECRET=your-secret-here
JWT_REFRESH_SECRET=your-other-secret-here
```

### 3. Database setup

Make sure MySQL is running, then create the database:
```sql
CREATE DATABASE taskflow_db;
```

Then run migrations and seed:
```bash
cd apps/api
npx prisma migrate dev --name init
npm run prisma:seed
```

### 4. Start development servers

```bash
# From repo root — starts both API and Web
npm run dev
```

Or individually:
```bash
# API (port 5000)
npm run dev --workspace=apps/api

# Web (port 3000)
npm run dev --workspace=apps/web
```

### 5. Open the app

- **Web:** http://localhost:3000
- **API:** http://localhost:5000
- **Health check:** http://localhost:5000/health

### Demo credentials (after seeding)

| User | Email | Password | Role |
|---|---|---|---|
| Alice Johnson | alice@taskflow.dev | Password1 | Workspace Owner |
| Bob Smith | bob@taskflow.dev | Password1 | Workspace Admin |
| Carol Williams | carol@taskflow.dev | Password1 | Member |

---

## API Reference

All endpoints return:
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": { },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

Paginated endpoints additionally include:
```json
{
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 100,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Auth

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Create account | — |
| POST | `/api/v1/auth/login` | Get tokens | — |
| POST | `/api/v1/auth/refresh` | Rotate tokens | Cookie |
| POST | `/api/v1/auth/logout` | Revoke token | ✓ |
| POST | `/api/v1/auth/logout-all` | Revoke all tokens | ✓ |
| GET  | `/api/v1/auth/me` | Current user | ✓ |

### Workspaces

| Method | Endpoint | Description |
|---|---|---|
| GET    | `/api/v1/workspaces` | List my workspaces |
| POST   | `/api/v1/workspaces` | Create workspace |
| GET    | `/api/v1/workspaces/:id` | Get with members + projects |
| PATCH  | `/api/v1/workspaces/:id` | Update (admin+) |
| POST   | `/api/v1/workspaces/:id/invite` | Add member |

### Projects

| Method | Endpoint | Description |
|---|---|---|
| GET    | `/api/v1/projects/workspace/:wId` | List projects |
| POST   | `/api/v1/projects` | Create project |
| GET    | `/api/v1/projects/:id` | Get with labels + members |
| PATCH  | `/api/v1/projects/:id` | Update project |
| DELETE | `/api/v1/projects/:id` | Archive project |
| GET    | `/api/v1/projects/:id/stats` | Statistics |

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| GET    | `/api/v1/tasks/project/:pid` | List with filters |
| POST   | `/api/v1/tasks/project/:pid` | Create task |
| GET    | `/api/v1/tasks/:id` | Full detail (comments, logs, sub-tasks) |
| PATCH  | `/api/v1/tasks/:id` | Update task |
| DELETE | `/api/v1/tasks/:id` | Delete task |
| POST   | `/api/v1/tasks/project/:pid/reorder` | Drag-drop reorder |

**Task filter query params:** `status`, `priority`, `assigneeId`, `search`

### Comments, Notifications, Search

| Method | Endpoint | Description |
|---|---|---|
| POST   | `/api/v1/comments/task/:taskId` | Add comment |
| PATCH  | `/api/v1/comments/:id` | Edit own comment |
| DELETE | `/api/v1/comments/:id` | Delete own comment |
| GET    | `/api/v1/notifications` | Paginated notifications |
| PATCH  | `/api/v1/notifications/:id/read` | Mark read |
| PATCH  | `/api/v1/notifications/read-all` | Mark all read |
| GET    | `/api/v1/search?q=query` | Global search |

---

## Database Schema

15 Prisma models with proper relations, indexes, and constraints:

```
User ─────────────┬─── WorkspaceMember ──── Workspace
                  ├─── ProjectMember   ──── Project ─── Label
                  ├─── Task (creator/assignee)         └─── Task ─── Comment
                  ├─── Comment                              └─── ActivityLog
                  ├─── Notification                         └─── Attachment
                  ├─── RefreshToken
                  └─── OAuthAccount
```

Key design choices:
- `Task.position: Float` — enables efficient reordering without bulk updates
- `Task.parentId` — self-referential for sub-tasks
- `RefreshToken.revokedAt` — soft revocation for token rotation audit
- `ActivityLog` — immutable audit trail for task changes
- Composite `@@unique` on junction tables prevent duplicate memberships
- `@@index` on frequently filtered columns (`taskId`, `assigneeId`, `dueDate`)

---

## Security

| Layer | Implementation |
|---|---|
| Password hashing | bcrypt with 12 salt rounds |
| Access tokens | JWT, 15min expiry, HS256 |
| Refresh tokens | JWT, 7d expiry, httpOnly cookie, rotated on use |
| HTTP headers | Helmet (CSP, HSTS, X-Frame-Options, etc.) |
| CORS | Origin whitelist, credentials: true |
| Rate limiting | 500 req/15min global, 20 req/15min on auth routes |
| Input validation | Zod schemas on all request bodies |
| SQL injection | Prisma parameterized queries (no raw SQL) |
| Secrets | Environment variables, never in source |

---

## Real-time Events

Socket.IO events emitted by the server:

| Room | Event | Trigger |
|---|---|---|
| `project:{id}` | `task:created` | New task |
| `project:{id}` | `task:updated` | Task field changed |
| `project:{id}` | `task:deleted` | Task deleted |
| `project:{id}` | `tasks:reordered` | Drag-drop reorder |
| `task:{id}` | `comment:created` | New comment |
| `task:{id}` | `comment:updated` | Comment edited |
| `task:{id}` | `comment:deleted` | Comment deleted |
| `task:{id}` | `typing:start` | User typing |
| `task:{id}` | `typing:stop` | User stopped typing |
| `user:{id}` | Any notification | Direct notification |

---

## Deployment

### Docker Compose (recommended)

```bash
docker compose up --build
```

This starts:
- PostgreSQL on port 5432
- API on port 5000 (runs migrations automatically)
- Web on port 3000

### Environment variables for production

```env
# Critical — change all of these
JWT_ACCESS_SECRET=<64-char random string>
JWT_REFRESH_SECRET=<64-char random string>
DATABASE_URL=postgresql://user:pass@host:5432/taskflow
CORS_ORIGIN=https://yourdomain.com
NODE_ENV=production
```

Generate secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## Running Tests

```bash
cd apps/api
npm test
```

Tests cover:
- Input validation (Zod schema enforcement)
- Auth error cases (401 on invalid credentials)
- Health check and API info endpoints
- Mocked Prisma for isolation

---

*Built for Task 4 (Advanced): Production Level Full Stack App*  
*Stack: Next.js 14 · Express · PostgreSQL · Prisma · Socket.IO · TypeScript · Tailwind CSS*
