# TaskFlow — Team Task Tracker API

A production-ready REST API + React frontend for team-based task management with authentication, RBAC, Redis caching, and Docker deployment.

## Quick Start

```bash
git clone <repo>
cd tasktracker
docker compose up --build
```

That's it. After ~60 seconds:
- **Frontend**: http://localhost:3000
- **API**: http://localhost:3001
- **Health check**: http://localhost:3001/health

The database is auto-migrated and seeded with demo data on first boot.

### Demo Credentials

| Role    | Email                 | Password    |
|---------|-----------------------|-------------|
| ADMIN   | admin@acme.com        | password123 |
| MANAGER | manager@acme.com      | password123 |
| MEMBER  | member@acme.com       | password123 |

---

## Stack

- **Backend**: Node.js + Express + Prisma ORM
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **Frontend**: React 18 + React Query + React Router
- **Auth**: JWT (access + refresh token rotation)
- **Containerization**: Docker + Docker Compose

---

## API Endpoints

### Auth
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | `/api/auth/register` | Public | Register + create/join org |
| POST | `/api/auth/login` | Public | Login, returns token pair |
| POST | `/api/auth/refresh` | Public | Rotate refresh token |
| POST | `/api/auth/logout` | Public | Revoke refresh token |
| GET  | `/api/auth/me` | Any | Current user info |

### Tasks
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET    | `/api/tasks` | Any | List tasks (paginated, filtered) |
| GET    | `/api/tasks/:id` | Any | Get single task |
| POST   | `/api/tasks` | ADMIN, MANAGER | Create task |
| PUT    | `/api/tasks/:id` | ADMIN, MANAGER | Update task |
| PATCH  | `/api/tasks/:id/status` | Any* | Advance task status |
| DELETE | `/api/tasks/:id` | ADMIN, MANAGER | Delete task |

*MEMBERs can only advance status on tasks assigned to them.

### Projects
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET    | `/api/projects` | Any | List projects |
| GET    | `/api/projects/:id` | Any | Get project |
| POST   | `/api/projects` | ADMIN, MANAGER | Create project |
| PUT    | `/api/projects/:id` | ADMIN, MANAGER | Update project |
| DELETE | `/api/projects/:id` | ADMIN | Delete project |

### Users
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET    | `/api/users` | Any | List org members |
| GET    | `/api/users/:id` | Any | Get user |
| PATCH  | `/api/users/:id/role` | ADMIN | Change role |
| DELETE | `/api/users/:id` | ADMIN | Remove user |

### Analytics
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET    | `/api/analytics` | ADMIN, MANAGER | Stats, overdue counts, avg completion |

---

## Role Permissions

| Action | ADMIN | MANAGER | MEMBER |
|--------|-------|---------|--------|
| Manage users (role, delete) | ✅ | ❌ | ❌ |
| Create/edit/delete projects | ✅ | ✅ | ❌ |
| Create/edit/delete tasks | ✅ | ✅ | ❌ |
| Advance any task status | ✅ | ✅ | ❌ |
| Advance own assigned task | ✅ | ✅ | ✅ |
| View all tasks | ✅ | ✅ | ❌ |
| View own tasks | ✅ | ✅ | ✅ |
| View analytics | ✅ | ✅ | ❌ |

RBAC is enforced at the middleware layer (`src/middleware/auth.js`) — not inside controller logic.

---

## Status Transitions

```
TODO ──→ IN_PROGRESS ──→ IN_REVIEW ──→ DONE
  ↘           ↘              ↘
         BLOCKED (reachable from any active state)
BLOCKED ──→ TODO or IN_PROGRESS
```

Transition validation is server-side. Invalid transitions return `400 INVALID_TRANSITION`.

---

## Caching Strategy

Redis caches the task list endpoint per assignee scope with a **5-minute TTL**.

**Cache key structure:**
```
tasks:assignee:{assigneeId}:{queryParamsHash}
```

- `assigneeId` is the filtered user ID, or `all` for ADMIN/MANAGER global views
- Query params (status, priority, page, limit) are included in the hash so different filter combinations are cached independently

**Invalidation approach — write-through invalidation:**

On any write operation (create, update, delete, status change), we invalidate:
1. All cache keys for the affected task's `assigneeId`  
2. All `tasks:assignee:all:*` keys (global views)

This means cache entries are deleted immediately on mutation, not lazily expired. The trade-off: slightly more Redis ops on write, but reads are always fresh after mutations.

**Design decision:** We chose pattern-based key deletion (`KEYS tasks:assignee:{id}:*`) over storing a single list of keys per user. This keeps the caching logic simple at the cost of a Redis `KEYS` scan — acceptable given the small key space in typical org sizes. At scale, a sorted set per user tracking their cache keys would be more efficient.

---

## Database Design

### Schema Overview

```
Organization
  └── User (many per org)
  └── Project (many per org)
        └── Task (many per project, optional)

User
  ├── assignedTasks → Task[]
  └── createdTasks  → Task[]

Task
  ├── assignee → User (nullable)
  ├── creator  → User
  └── project  → Project (nullable)
```

### Design Decision: Indexes

Tasks table has indexes on: `status`, `assigneeId`, `dueDate`, `priority`, `projectId`.

**Why:** The two hottest query patterns are:
1. **List tasks by assignee** (MEMBER view) — `assigneeId` index makes this O(log n) instead of full scan
2. **Filter by status + sort by dueDate** — composite workload served by both indexes

We chose separate single-column indexes over a composite `(assigneeId, status)` index because:
- Each column is independently useful for different filter combinations
- The query planner can combine them with a bitmap index scan
- A composite index would only help when both columns are in the WHERE clause

**RefreshToken** has an index on `token` (for O(1) lookup on auth) and `userId` (for cascade delete performance).

---

## Error Response Format

All errors follow a consistent shape:

```json
{
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "due_date must be a future date"
}
```

Common error codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INVALID_TRANSITION`, `RATE_LIMIT_EXCEEDED`, `INTERNAL_ERROR`

---

## What I'd Improve With More Time

1. **WebSocket notifications** — Real-time push when a task's status changes, using Socket.io with room-per-user
2. **Full-text search** on task title/description using PostgreSQL `tsvector`
3. **Audit log** — append-only event table tracking every status transition and assignment change
4. **Refresh token family tracking** — detect refresh token reuse attacks (stolen tokens) by tracking token families and revoking all siblings on reuse
5. **Integration tests** — Supertest suite covering the auth flow and RBAC matrix (36 role × action combinations)
6. **Rate limiting per-user** — current rate limiting is IP-based; per-JWT-user limiting would be more accurate behind load balancers
7. **Task comments** — threaded comments on tasks for async team communication
8. **Email notifications** — notify assignee when a task is assigned or approaching due date

---

## Project Structure

```
tasktracker/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── config/          # DB + Redis clients
│   │   ├── controllers/     # Request handlers (thin layer)
│   │   ├── middleware/       # auth, RBAC, validation, error handling
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Business logic (tasks, auth)
│   │   └── utils/           # seed script
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # Layout, UI primitives, TaskModal
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Dashboard, Tasks, Projects, Users, Analytics
│   │   └── services/        # Axios API client
│   └── Dockerfile
├── docker-compose.yml
├── TaskFlow.postman_collection.json
└── README.md
```
