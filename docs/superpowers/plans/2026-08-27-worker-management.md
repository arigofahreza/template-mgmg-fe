# Worker Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Worker Management menu (superadmin-only) where operators configure ETL/Broadcast engine topic subscriptions and trigger container restarts via Portainer, with a UX bridge that shows worker assignment badges directly in the Data Source topic list.

**Architecture:** Worker configs are persisted in a new `worker_configs` DB table (single source of truth). Topic-subscription changes write to DB then call Portainer REST API to restart the container; all other worker metadata changes (name, description, Portainer connection info) do NOT trigger restart. The FE Data Source page loads workers silently on mount and decorates each topic row with a "Consumed by: <worker>" badge, so the connection is visible without leaving the page.

**Tech Stack:** FastAPI + psycopg2 RealDictCursor (BE), Next.js 16 / React 19 + shadcn/ui + framer-motion + Tailwind (FE), Portainer REST API for container restart.

**Spec:** No separate spec doc — requirements derived from session discussion. Rule: only topic-subscription changes require restart; all other config is hot-loaded by the engine from DB per message.

## Global Constraints

- Python 3.11+; FastAPI ≥ 0.111.0; psycopg2-binary ≥ 2.9.9; pydantic ≥ 2.7.0
- No ORM — raw SQL via `get_db_connection()` / `RealDictCursor` pattern (see `services/delivery_service.py`)
- Connection pattern: `conn = get_db_connection()` + `cursor = conn.cursor()` + `try/finally cursor.close(); conn.close()` — NOT `with conn:`
- All BE mutation methods: `conn.commit()` on success, `conn.rollback()` on exception
- All admin/worker endpoints gated with `Depends(require_permission(path, method))` from `casbin_enforcer.py`
- No TypeScript `any`; no `@ts-ignore`
- All FE components: `'use client'`; named exports (not default)
- FE animation: use `staggerContainer`/`staggerItem` from `@/lib/animations` for page entrance
- UI tokens: `bg-card border border-border rounded-xl`; `text-muted-foreground`; `text-primary`; no raw hex
- Workers sidebar item: `superadminOnly: true` (same pattern as `/user-role`)
- Worker types: `'etl'` and `'broadcast'` only
- No `requests` lib — use `urllib.request` from stdlib for Portainer HTTP call
- seed.py must be updated with new casbin rules before testing

---

## File Map

### BE (`template-service-api`)

| File | Action | Responsibility |
|------|--------|----------------|
| `migrations/create_worker_configs.sql` | Create | DDL for `worker_configs` table |
| `config.py` | Modify | Add `PORTAINER_URL`, `PORTAINER_TOKEN` env vars |
| `models/worker.py` | Create | Pydantic request/response models |
| `services/portainer_service.py` | Create | Portainer container restart via stdlib `urllib.request` |
| `services/worker_service.py` | Create | CRUD + topic-update-with-restart logic |
| `routers/workers.py` | Create | REST endpoints (GET/POST/PUT/DELETE + /topics + /restart) |
| `main.py` | Modify | Register workers router |
| `seed.py` | Modify | Add casbin rules for workers endpoints |

### FE (`template-mgmg-fe`)

| File | Action | Responsibility |
|------|--------|----------------|
| `lib/api/workers.ts` | Create | Types + API client functions |
| `components/worker-management/WorkerManagement.tsx` | Create | Page component — worker cards, form dialog, topic picker dialog |
| `components/data-source/DataSource.tsx` | Modify | Fetch workers on mount, pass as prop to TopicManagement |
| `components/data-source/TopicManagement.tsx` | Modify | Accept `workers` prop, add WORKER column to topic table |
| `app/(dashboard)/workers/page.tsx` | Create | Next.js page route |
| `components/layout/Sidebar.tsx` | Modify | Add Workers nav item (superadminOnly) |

---

### Task 1: BE — DDL migration + config

**Files:**
- Create: `template-service-api/migrations/create_worker_configs.sql`
- Modify: `template-service-api/config.py`

**Interfaces:**
- Consumes: `set_updated_at()` trigger function (already exists from `001_rbac.sql`)
- Produces: `worker_configs` table with columns `id uuid`, `name text UNIQUE`, `worker_type varchar(50)`, `topics text[]`, `description text`, `portainer_endpoint_id int`, `portainer_container_ids text[]`, `created_at timestamptz`, `updated_at timestamptz`

- [ ] **Step 1: Create migration file**

```sql
-- migrations/create_worker_configs.sql

CREATE TABLE IF NOT EXISTS public.worker_configs (
    id                     uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name                   text UNIQUE NOT NULL,
    worker_type            varchar(50) NOT NULL CHECK (worker_type IN ('etl', 'broadcast')),
    topics                 text[] NOT NULL DEFAULT '{}',
    description            text,
    portainer_endpoint_id   int,
    portainer_container_ids text[] NOT NULL DEFAULT '{}',
    created_at              timestamptz DEFAULT now() NOT NULL,
    updated_at             timestamptz DEFAULT now() NOT NULL
);

-- set_updated_at() already exists from 001_rbac.sql
CREATE TRIGGER trg_worker_configs_updated_at
    BEFORE UPDATE ON worker_configs
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

- [ ] **Step 2: Run migration against the DB**

```bash
psql $DATABASE_URL -f migrations/create_worker_configs.sql
```

Expected: `CREATE TABLE`, `CREATE TRIGGER` — no errors.

- [ ] **Step 3: Add Portainer env vars to config.py**

Open `config.py`. Inside the `Config` class, after the `JWT_*` block, add:

```python
    PORTAINER_URL = os.getenv('PORTAINER_URL', '')
    PORTAINER_TOKEN = os.getenv('PORTAINER_TOKEN', '')
```

- [ ] **Step 4: Verify config loads without error**

```bash
python -c "from config import Config; print(Config.PORTAINER_URL)"
```

Expected: prints empty string (or real URL if env var set). No `ImportError`.

- [ ] **Step 5: Commit**

```bash
git add migrations/create_worker_configs.sql config.py
git commit -m "feat(workers): add worker_configs DDL migration and Portainer config vars"
```

---

### Task 2: BE — Pydantic models + Portainer service + Worker service

**Files:**
- Create: `template-service-api/models/worker.py`
- Create: `template-service-api/services/portainer_service.py`
- Create: `template-service-api/services/worker_service.py`

**Interfaces:**
- Consumes: `get_db_connection()` from `database.py`; `Config.PORTAINER_URL`, `Config.PORTAINER_TOKEN` from `config.py` (Task 1)
- Produces:
  - `WorkerCreate(name, worker_type, topics, description, portainer_endpoint_id, portainer_container_ids: list[str])` — Pydantic model
  - `WorkerUpdate(name?, worker_type?, description?, portainer_endpoint_id?, portainer_container_ids?: list[str])` — Pydantic model
  - `WorkerTopicsUpdate(topics: list[str])` — Pydantic model
  - `PortainerService.restart_container(endpoint_id: int, container_id: str) -> None`
  - `WorkerService.list_workers() -> list[dict]`
  - `WorkerService.get_worker(worker_id: str) -> dict | None`
  - `WorkerService.create_worker(data: WorkerCreate) -> dict`
  - `WorkerService.update_worker(worker_id: str, data: WorkerUpdate) -> dict | None`
  - `WorkerService.update_worker_topics(worker_id: str, data: WorkerTopicsUpdate) -> dict | None`
  - `WorkerService.restart_worker(worker_id: str) -> None`
  - `WorkerService.delete_worker(worker_id: str) -> bool`

- [ ] **Step 1: Create `models/worker.py`**

```python
from pydantic import BaseModel
from typing import Literal, Optional

WorkerType = Literal['etl', 'broadcast']


class WorkerCreate(BaseModel):
    name: str
    worker_type: WorkerType
    topics: list[str] = []
    description: Optional[str] = None
    portainer_endpoint_id: Optional[int] = None
    portainer_container_ids: list[str] = []


class WorkerUpdate(BaseModel):
    name: Optional[str] = None
    worker_type: Optional[WorkerType] = None
    description: Optional[str] = None
    portainer_endpoint_id: Optional[int] = None
    portainer_container_ids: Optional[list[str]] = None


class WorkerTopicsUpdate(BaseModel):
    topics: list[str]
```

- [ ] **Step 2: Create `services/portainer_service.py`**

Uses stdlib `urllib.request` — no external dependency needed.

```python
import urllib.request
import urllib.error
from config import Config


class PortainerService:

    @staticmethod
    def restart_container(endpoint_id: int, container_id: str) -> None:
        if not Config.PORTAINER_URL or not Config.PORTAINER_TOKEN:
            raise Exception(
                "Portainer not configured: set PORTAINER_URL and PORTAINER_TOKEN env vars"
            )
        url = (
            f"{Config.PORTAINER_URL}/api/endpoints/{endpoint_id}"
            f"/docker/containers/{container_id}/restart"
        )
        req = urllib.request.Request(url, method='POST')
        req.add_header('X-API-Key', Config.PORTAINER_TOKEN)
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                if resp.status not in (200, 204):
                    raise Exception(f"Portainer restart failed: HTTP {resp.status}")
        except urllib.error.HTTPError as e:
            raise Exception(f"Portainer restart failed: HTTP {e.code} {e.reason}")
        except urllib.error.URLError as e:
            raise Exception(f"Portainer unreachable: {e.reason}")
```

- [ ] **Step 3: Create `services/worker_service.py`**

```python
from database import get_db_connection
from models.worker import WorkerCreate, WorkerUpdate, WorkerTopicsUpdate
from services.portainer_service import PortainerService


def _row_to_dict(row) -> dict:
    d = dict(row)
    d['id'] = str(d['id'])
    return d


WORKER_COLS = (
    "id, name, worker_type, topics, description, "
    "portainer_endpoint_id, portainer_container_ids, created_at, updated_at"
)


class WorkerService:

    @staticmethod
    def list_workers() -> list[dict]:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(f"SELECT {WORKER_COLS} FROM worker_configs ORDER BY name")
            return [_row_to_dict(r) for r in cursor.fetchall()]
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def get_worker(worker_id: str) -> dict | None:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                f"SELECT {WORKER_COLS} FROM worker_configs WHERE id = %s",
                (worker_id,)
            )
            row = cursor.fetchone()
            return _row_to_dict(row) if row else None
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def create_worker(data: WorkerCreate) -> dict:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(f"""
                INSERT INTO worker_configs
                    (name, worker_type, topics, description,
                     portainer_endpoint_id, portainer_container_ids)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING {WORKER_COLS}
            """, (
                data.name, data.worker_type, data.topics, data.description,
                data.portainer_endpoint_id, data.portainer_container_ids,
            ))
            row = cursor.fetchone()
            conn.commit()
            return _row_to_dict(row)
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def update_worker(worker_id: str, data: WorkerUpdate) -> dict | None:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(f"""
                UPDATE worker_configs SET
                    name                    = COALESCE(%s, name),
                    worker_type             = COALESCE(%s, worker_type),
                    description             = COALESCE(%s, description),
                    portainer_endpoint_id   = COALESCE(%s, portainer_endpoint_id),
                    portainer_container_ids = COALESCE(%s, portainer_container_ids),
                    updated_at              = now()
                WHERE id = %s
                RETURNING {WORKER_COLS}
            """, (
                data.name, data.worker_type, data.description,
                data.portainer_endpoint_id, data.portainer_container_ids,
                worker_id,
            ))
            row = cursor.fetchone()
            conn.commit()
            return _row_to_dict(row) if row else None
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def update_worker_topics(worker_id: str, data: WorkerTopicsUpdate) -> dict | None:
        """Update topics array in DB, then restart via Portainer if container is configured."""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(f"""
                UPDATE worker_configs
                SET topics = %s, updated_at = now()
                WHERE id = %s
                RETURNING {WORKER_COLS}
            """, (data.topics, worker_id))
            row = cursor.fetchone()
            if not row:
                conn.rollback()
                return None
            conn.commit()
            updated = _row_to_dict(row)
            # Restart ALL registered container instances when topics change
            endpoint_id = updated.get('portainer_endpoint_id')
            container_ids = updated.get('portainer_container_ids') or []
            if endpoint_id and container_ids:
                for container_id in container_ids:
                    PortainerService.restart_container(endpoint_id, container_id)
            return updated
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def restart_worker(worker_id: str) -> None:
        """Manual restart — reads portainer config from DB then calls Portainer."""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "SELECT portainer_endpoint_id, portainer_container_ids "
                "FROM worker_configs WHERE id = %s",
                (worker_id,)
            )
            row = cursor.fetchone()
            if not row:
                raise Exception("Worker not found")
            endpoint_id = row['portainer_endpoint_id']
            container_ids = row['portainer_container_ids'] or []
            if not endpoint_id or not container_ids:
                raise Exception("Worker has no Portainer container configured")
            for container_id in container_ids:
                PortainerService.restart_container(endpoint_id, container_id)
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def delete_worker(worker_id: str) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "DELETE FROM worker_configs WHERE id = %s RETURNING id",
                (worker_id,)
            )
            deleted = cursor.fetchone() is not None
            conn.commit()
            return deleted
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()
```

- [ ] **Step 4: Verify imports resolve**

```bash
python -c "
from models.worker import WorkerCreate, WorkerUpdate, WorkerTopicsUpdate
from services.portainer_service import PortainerService
from services.worker_service import WorkerService
print('imports ok')
"
```

Expected: `imports ok` — no `ImportError`.

- [ ] **Step 5: Commit**

```bash
git add models/worker.py services/portainer_service.py services/worker_service.py
git commit -m "feat(workers): add worker models, PortainerService, and WorkerService CRUD"
```

---

### Task 3: BE — Router + main.py + seed.py

**Files:**
- Create: `template-service-api/routers/workers.py`
- Modify: `template-service-api/main.py`
- Modify: `template-service-api/seed.py`

**Interfaces:**
- Consumes: `WorkerCreate`, `WorkerUpdate`, `WorkerTopicsUpdate` from `models/worker` (Task 2); `WorkerService` from `services/worker_service` (Task 2); `require_permission` from `casbin_enforcer`
- Produces: REST endpoints:
  - `GET /api/v1/workers` → `list[dict]`
  - `GET /api/v1/workers/{worker_id}` → `dict`
  - `POST /api/v1/workers` → `dict` (201)
  - `PUT /api/v1/workers/{worker_id}` → `dict`
  - `PUT /api/v1/workers/{worker_id}/topics` → `dict` (triggers restart)
  - `POST /api/v1/workers/{worker_id}/restart` → `{"restarted": true}`
  - `DELETE /api/v1/workers/{worker_id}` → 204

- [ ] **Step 1: Create `routers/workers.py`**

```python
from fastapi import APIRouter, HTTPException, Depends
from models.worker import WorkerCreate, WorkerUpdate, WorkerTopicsUpdate
from services.worker_service import WorkerService
from casbin_enforcer import require_permission

router = APIRouter()

VALID_WORKER_TYPES = {'etl', 'broadcast'}


@router.get("/workers")
def list_workers(
    _user=Depends(require_permission('/api/v1/workers', 'GET'))
):
    try:
        return WorkerService.list_workers()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workers/{worker_id}")
def get_worker(
    worker_id: str,
    _user=Depends(require_permission('/api/v1/workers/*', 'GET'))
):
    worker = WorkerService.get_worker(worker_id)
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")
    return worker


@router.post("/workers", status_code=201)
def create_worker(
    data: WorkerCreate,
    _user=Depends(require_permission('/api/v1/workers', 'POST'))
):
    if data.worker_type not in VALID_WORKER_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"worker_type must be one of: {', '.join(VALID_WORKER_TYPES)}"
        )
    try:
        return WorkerService.create_worker(data)
    except Exception as e:
        if 'unique' in str(e).lower():
            raise HTTPException(status_code=409, detail=f"Worker '{data.name}' already exists")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/workers/{worker_id}")
def update_worker(
    worker_id: str,
    data: WorkerUpdate,
    _user=Depends(require_permission('/api/v1/workers/*', 'PUT'))
):
    if data.worker_type and data.worker_type not in VALID_WORKER_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"worker_type must be one of: {', '.join(VALID_WORKER_TYPES)}"
        )
    try:
        worker = WorkerService.update_worker(worker_id, data)
    except Exception as e:
        if 'unique' in str(e).lower():
            raise HTTPException(status_code=409, detail="Worker name already exists")
        raise HTTPException(status_code=500, detail=str(e))
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")
    return worker


@router.put("/workers/{worker_id}/topics")
def update_worker_topics(
    worker_id: str,
    data: WorkerTopicsUpdate,
    _user=Depends(require_permission('/api/v1/workers/*', 'PUT'))
):
    try:
        worker = WorkerService.update_worker_topics(worker_id, data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")
    return worker


@router.post("/workers/{worker_id}/restart")
def restart_worker(
    worker_id: str,
    _user=Depends(require_permission('/api/v1/workers/*', 'POST'))
):
    try:
        WorkerService.restart_worker(worker_id)
        return {"restarted": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/workers/{worker_id}", status_code=204)
def delete_worker(
    worker_id: str,
    _user=Depends(require_permission('/api/v1/workers/*', 'DELETE'))
):
    deleted = WorkerService.delete_worker(worker_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Worker not found")
```

- [ ] **Step 2: Register router in `main.py`**

In `main.py`, add the import and `include_router` call. Read the current import line (line 5) and extend it:

```python
# Change this line:
from routers import templates, dashboard, logs, auth as auth_router, live_view as live_view_router, preferences as preferences_router, delivery as delivery_router, kafka as kafka_router, admin as admin_router

# To (add workers import):
from routers import templates, dashboard, logs, auth as auth_router, live_view as live_view_router, preferences as preferences_router, delivery as delivery_router, kafka as kafka_router, admin as admin_router, workers as workers_router
```

After the existing `app.include_router(admin_router.router, ...)` line, add:

```python
app.include_router(workers_router.router, prefix="/api/v1", tags=["Workers"])
```

- [ ] **Step 3: Add casbin rules to `seed.py`**

In `seed.py`, inside `CASBIN_RULES`, after the last superadmin block, add:

```python
    # Workers — read for all roles (Data Source UX bridge)
    ("p", "maker",      "/api/v1/workers", "GET"),
    ("p", "checker",    "/api/v1/workers", "GET"),
    ("p", "superadmin", "/api/v1/workers", "GET"),
    # Workers — write for superadmin only
    ("p", "superadmin", "/api/v1/workers", "POST"),
    ("p", "superadmin", "/api/v1/workers/*", "GET"),
    ("p", "superadmin", "/api/v1/workers/*", "PUT"),
    ("p", "superadmin", "/api/v1/workers/*", "DELETE"),
    ("p", "superadmin", "/api/v1/workers/*", "POST"),
    # Superadmin — Kafka access (needed for Worker topic picker and Data Source page)
    ("p", "superadmin", "/api/v1/kafka/brokers",   "GET"),
    ("p", "superadmin", "/api/v1/kafka/brokers/*",  "GET"),
    ("p", "superadmin", "/api/v1/kafka/topics/messages", "GET"),
```

- [ ] **Step 4: Run seed to apply new casbin rules**

```bash
python seed.py
```

Expected: `Seed complete.` — no errors.

- [ ] **Step 5: Start server and smoke-test endpoints**

```bash
uvicorn main:app --reload &
# login first to get TOKEN
TOKEN=$(curl -s -X POST http://localhost:8123/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"superadmin@bni.co.id","password":"superadmin123"}' | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# List (should return empty array [])
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8123/api/v1/workers

# Create
curl -s -X POST http://localhost:8123/api/v1/workers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"etl-engine","worker_type":"etl","description":"ETL segment/preference processor"}'

# List again (should return 1 item)
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8123/api/v1/workers
```

Expected: Create returns JSON with `id`, `name`, `topics: []`; list returns array with 1 item.

- [ ] **Step 6: Commit**

```bash
git add routers/workers.py main.py seed.py
git commit -m "feat(workers): add workers router, wire into main, add casbin rules"
```

---

### Task 4: FE — API client (`lib/api/workers.ts`)

**Files:**
- Create: `template-mgmg-fe/lib/api/workers.ts`

**Interfaces:**
- Consumes: `getAuthToken()` from `@/lib/auth`; `NEXT_PUBLIC_API_URL` env var
- Produces:
  - `type WorkerType = 'etl' | 'broadcast'`
  - `interface WorkerAPI { id, name, worker_type, topics, description, portainer_endpoint_id, portainer_container_ids: string[], created_at, updated_at }`
  - `interface WorkerCreatePayload { name, worker_type, topics?, description?, portainer_endpoint_id?, portainer_container_ids?: string[] }`
  - `interface WorkerUpdatePayload { name?, worker_type?, description?, portainer_endpoint_id?, portainer_container_ids?: string[] | null }`
  - `fetchWorkers(): Promise<WorkerAPI[]>`
  - `createWorker(data: WorkerCreatePayload): Promise<WorkerAPI>`
  - `updateWorker(id: string, data: WorkerUpdatePayload): Promise<WorkerAPI>`
  - `updateWorkerTopics(id: string, topics: string[]): Promise<WorkerAPI>`
  - `restartWorker(id: string): Promise<void>`
  - `deleteWorker(id: string): Promise<void>`

- [ ] **Step 1: Create `lib/api/workers.ts`**

```typescript
import { getAuthToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function authHeader(): HeadersInit {
  return {
    Authorization: `Bearer ${getAuthToken()}`,
    'Content-Type': 'application/json',
  }
}

export type WorkerType = 'etl' | 'broadcast'

export interface WorkerAPI {
  id: string
  name: string
  worker_type: WorkerType
  topics: string[]
  description: string | null
  portainer_endpoint_id: number | null
  portainer_container_ids: string[]
  created_at: string
  updated_at: string
}

export interface WorkerCreatePayload {
  name: string
  worker_type: WorkerType
  topics?: string[]
  description?: string
  portainer_endpoint_id?: number | null
  portainer_container_ids?: string[]
}

export interface WorkerUpdatePayload {
  name?: string
  worker_type?: WorkerType
  description?: string | null
  portainer_endpoint_id?: number | null
  portainer_container_ids?: string[] | null
}

async function handleError(res: Response, fallback: string): Promise<never> {
  const err = await res.json().catch(() => ({})) as { detail?: string }
  throw new Error(err.detail ?? `${fallback}: ${res.status}`)
}

export async function fetchWorkers(): Promise<WorkerAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/workers`, { headers: authHeader() })
  if (!res.ok) return handleError(res, 'Workers fetch error')
  return res.json()
}

export async function createWorker(data: WorkerCreatePayload): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers`, {
    method: 'POST',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) return handleError(res, 'Create worker error')
  return res.json()
}

export async function updateWorker(id: string, data: WorkerUpdatePayload): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) return handleError(res, 'Update worker error')
  return res.json()
}

export async function updateWorkerTopics(id: string, topics: string[]): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}/topics`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify({ topics }),
  })
  if (!res.ok) return handleError(res, 'Update topics error')
  return res.json()
}

export async function restartWorker(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}/restart`, {
    method: 'POST',
    headers: authHeader(),
  })
  if (!res.ok) return handleError(res, 'Restart error')
}

export async function deleteWorker(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (!res.ok) return handleError(res, 'Delete worker error')
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -20
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add lib/api/workers.ts
git commit -m "feat(workers): add workers API client and types"
```

---

### Task 5: FE — WorkerManagement page component

**Files:**
- Create: `template-mgmg-fe/components/worker-management/WorkerManagement.tsx`

**Interfaces:**
- Consumes: `fetchWorkers`, `createWorker`, `updateWorker`, `updateWorkerTopics`, `restartWorker`, `deleteWorker`, `WorkerAPI`, `WorkerCreatePayload`, `WorkerUpdatePayload` from `@/lib/api/workers` (Task 4); `fetchBrokers`, `fetchTopics` from `@/lib/api/kafka`; `staggerContainer`, `staggerItem` from `@/lib/animations`; shadcn components from `@/components/ui/*`; `toast` from `sonner`
- Produces: `WorkerManagement` — named export, default export from page route (Task 7)

**UX design:**
- Page header: "Worker Management" + "Add Worker" button (superadmin only sees this page anyway)
- Stat cards: total workers, workers with Portainer configured
- Worker cards grid: each card shows name, type badge, topic pills, Portainer status, action buttons
- "Add Worker" / "Edit Config" dialog: name, type, description, Portainer endpoint ID, Portainer container ID fields. Footer note: "Topic assignments managed via Edit Topics (triggers restart)"
- "Edit Topics" dialog: broker dropdown → topic checklist → warning if Portainer configured → Save
- "Restart" button: `confirm()` → `restartWorker()`
- "Delete" button: `confirm()` → `deleteWorker()`
- Workers with no Portainer config show a warning: "No container configured — restart will not be triggered"

- [ ] **Step 1: Create `components/worker-management/WorkerManagement.tsx`**

```tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Plus, Settings, Tags, RotateCcw, Trash2, Server, Cpu, Radio,
  AlertTriangle, CheckCircle2, X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { staggerContainer, staggerItem } from '@/lib/animations'
import {
  fetchWorkers, createWorker, updateWorker, updateWorkerTopics,
  restartWorker, deleteWorker,
  type WorkerAPI, type WorkerCreatePayload, type WorkerUpdatePayload, type WorkerType,
} from '@/lib/api/workers'
import { fetchBrokers, fetchTopics, type BrokerAPI, type TopicAPI } from '@/lib/api/kafka'

// ── Constants ─────────────────────────────────────────────────────────────────

const WORKER_TYPE_LABELS: Record<WorkerType, string> = {
  etl: 'ETL Engine',
  broadcast: 'Broadcast Engine',
}

const WORKER_TYPE_COLORS: Record<WorkerType, string> = {
  etl: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  broadcast: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
}

// ── Worker Form Dialog ────────────────────────────────────────────────────────

interface WorkerFormDialogProps {
  open: boolean
  onClose: () => void
  initial?: WorkerAPI
  onSaved: (w: WorkerAPI) => void
}

function WorkerFormDialog({ open, onClose, initial, onSaved }: WorkerFormDialogProps) {
  const [form, setForm] = useState({
    name: '',
    worker_type: 'etl' as WorkerType,
    description: '',
    portainer_endpoint_id: '',
    portainer_container_ids: [] as string[],
  })
  const [newContainerId, setNewContainerId] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setForm({
        name: initial?.name ?? '',
        worker_type: initial?.worker_type ?? 'etl',
        description: initial?.description ?? '',
        portainer_endpoint_id: initial?.portainer_endpoint_id?.toString() ?? '',
        portainer_container_ids: initial?.portainer_container_ids ?? [],
      })
      setNewContainerId('')
    }
  }, [open, initial])

  const addContainerId = () => {
    const trimmed = newContainerId.trim()
    if (!trimmed || form.portainer_container_ids.includes(trimmed)) return
    setForm(p => ({ ...p, portainer_container_ids: [...p.portainer_container_ids, trimmed] }))
    setNewContainerId('')
  }

  const removeContainerId = (idx: number) => {
    setForm(p => ({ ...p, portainer_container_ids: p.portainer_container_ids.filter((_, i) => i !== idx) }))
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      const payload: WorkerCreatePayload & WorkerUpdatePayload = {
        name: form.name.trim(),
        worker_type: form.worker_type,
        description: form.description.trim() || null,
        portainer_endpoint_id: form.portainer_endpoint_id
          ? parseInt(form.portainer_endpoint_id, 10)
          : null,
        portainer_container_ids: form.portainer_container_ids,
      }
      const saved = initial
        ? await updateWorker(initial.id, payload as WorkerUpdatePayload)
        : await createWorker({ ...payload, topics: [] })
      onSaved(saved)
      toast.success(`Worker "${saved.name}" ${initial ? 'updated' : 'created'}`)
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save worker')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Worker Config' : 'Add Worker'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Worker Name</label>
            <Input
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. etl-engine"
              className="h-8 text-sm"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Type</label>
            <Select
              value={form.worker_type}
              onValueChange={v => setForm(p => ({ ...p, worker_type: v as WorkerType }))}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="etl" className="text-sm">ETL Engine</SelectItem>
                <SelectItem value="broadcast" className="text-sm">Broadcast Engine</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Description <span className="text-muted-foreground/60">(optional)</span>
            </label>
            <Input
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="What does this worker do?"
              className="h-8 text-sm"
            />
          </div>

          <div className="rounded-lg border border-border p-3 space-y-3 bg-muted/20">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Server className="h-3 w-3" /> Portainer Instances
            </p>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Endpoint ID</label>
              <Input
                type="number"
                value={form.portainer_endpoint_id}
                onChange={e => setForm(p => ({ ...p, portainer_endpoint_id: e.target.value }))}
                placeholder="1"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Container IDs
                <span className="ml-1 text-muted-foreground/60">
                  ({form.portainer_container_ids.length} instance{form.portainer_container_ids.length !== 1 ? 's' : ''})
                </span>
              </label>
              {form.portainer_container_ids.length > 0 && (
                <div className="flex flex-col gap-1">
                  {form.portainer_container_ids.map((cid, i) => (
                    <div key={i} className="flex items-center gap-2 bg-muted/40 rounded px-2 py-1">
                      <span className="text-xs font-mono flex-1 truncate text-foreground">{cid}</span>
                      <button
                        type="button"
                        onClick={() => removeContainerId(i)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        aria-label={`Remove container ${cid}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={newContainerId}
                  onChange={e => setNewContainerId(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addContainerId() } }}
                  placeholder="Container ID (e.g. abc123de...)"
                  className="h-7 text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 flex-shrink-0"
                  onClick={addContainerId}
                  disabled={!newContainerId.trim()}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground bg-muted/40 rounded-md px-2.5 py-2">
            Topic assignments are managed separately via <strong>Edit Topics</strong> — changing topics triggers a container restart.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || !form.name.trim()}>
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Worker'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Topic Picker Dialog ───────────────────────────────────────────────────────

interface TopicPickerDialogProps {
  open: boolean
  onClose: () => void
  worker: WorkerAPI
  onSaved: (w: WorkerAPI) => void
}

function TopicPickerDialog({ open, onClose, worker, onSaved }: TopicPickerDialogProps) {
  const [brokers, setBrokers] = useState<BrokerAPI[]>([])
  const [selectedBrokerId, setSelectedBrokerId] = useState('')
  const [availableTopics, setAvailableTopics] = useState<TopicAPI[]>([])
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [loadingBrokers, setLoadingBrokers] = useState(false)
  const [loadingTopics, setLoadingTopics] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setSelectedTopics(new Set(worker.topics))
    setSearch('')
    setAvailableTopics([])
    setSelectedBrokerId('')
    setLoadingBrokers(true)
    fetchBrokers()
      .then(data => {
        setBrokers(data)
        if (data.length > 0) setSelectedBrokerId(data[0].id)
      })
      .catch(() => toast.error('Failed to load brokers'))
      .finally(() => setLoadingBrokers(false))
  }, [open, worker.topics])

  useEffect(() => {
    if (!selectedBrokerId) return
    setLoadingTopics(true)
    fetchTopics(selectedBrokerId)
      .then(setAvailableTopics)
      .catch(() => toast.error('Failed to load topics'))
      .finally(() => setLoadingTopics(false))
  }, [selectedBrokerId])

  const filteredTopics = availableTopics.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase())
  )

  const toggleTopic = (name: string) => {
    setSelectedTopics(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await updateWorkerTopics(worker.id, [...selectedTopics])
      onSaved(updated)
      const instanceCount = worker.portainer_container_ids.length
      toast.success('Topics updated' + (instanceCount > 0 ? ` — restarting ${instanceCount} container${instanceCount !== 1 ? 's' : ''}` : ''))
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update topics')
    } finally {
      setSaving(false)
    }
  }

  const hasPortainer = !!(worker.portainer_endpoint_id && worker.portainer_container_ids.length > 0)

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tags className="h-4 w-4" />
            Edit Topics — <span className="font-mono text-sm">{worker.name}</span>
          </DialogTitle>
        </DialogHeader>

        {hasPortainer && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Saving topic changes will <strong>restart all {worker.portainer_container_ids.length} container instance{worker.portainer_container_ids.length !== 1 ? 's' : ''}</strong> via Portainer.
            </p>
          </div>
        )}

        {!hasPortainer && (
          <div className="flex items-start gap-2 rounded-lg bg-muted/40 border border-border px-3 py-2.5">
            <AlertTriangle className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              No Portainer containers configured — topics will be saved but no restart triggered.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {/* Broker selector */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Broker</label>
            {loadingBrokers ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <Select value={selectedBrokerId} onValueChange={setSelectedBrokerId}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Select broker..." />
                </SelectTrigger>
                <SelectContent>
                  {brokers.map(b => (
                    <SelectItem key={b.id} value={b.id} className="text-sm">
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Topic search */}
          <Input
            placeholder="Filter topics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-8 text-sm"
          />

          {/* Topic list */}
          <div className="max-h-52 overflow-y-auto rounded-lg border border-border divide-y divide-border">
            {loadingTopics ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2.5 px-3 py-2">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-3 w-48" />
                </div>
              ))
            ) : filteredTopics.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {availableTopics.length === 0
                  ? 'Select a broker to load topics'
                  : 'No topics match filter'}
              </p>
            ) : (
              filteredTopics.map(t => (
                <label
                  key={t.name}
                  className="flex items-center gap-2.5 px-3 py-2 hover:bg-muted/30 cursor-pointer"
                >
                  <Checkbox
                    checked={selectedTopics.has(t.name)}
                    onCheckedChange={() => toggleTopic(t.name)}
                    className="flex-shrink-0"
                  />
                  <span className="text-xs font-mono text-foreground truncate">{t.name}</span>
                </label>
              ))
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {selectedTopics.size} topic{selectedTopics.size !== 1 ? 's' : ''} selected
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Topics'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Worker Card ───────────────────────────────────────────────────────────────

interface WorkerCardProps {
  worker: WorkerAPI
  onEdit: (w: WorkerAPI) => void
  onEditTopics: (w: WorkerAPI) => void
  onRestart: (w: WorkerAPI) => void
  onDelete: (w: WorkerAPI) => void
}

function WorkerCard({ worker, onEdit, onEditTopics, onRestart, onDelete }: WorkerCardProps) {
  const hasPortainer = !!(worker.portainer_endpoint_id && worker.portainer_container_ids.length > 0)

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground truncate">{worker.name}</span>
            <span className={cn(
              'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
              WORKER_TYPE_COLORS[worker.worker_type]
            )}>
              {WORKER_TYPE_LABELS[worker.worker_type]}
            </span>
          </div>
          {worker.description && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{worker.description}</p>
          )}
        </div>
        {/* Portainer status */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {hasPortainer ? (
            <span className="flex items-center gap-1 text-[10px] text-green-600 dark:text-green-400">
              <CheckCircle2 className="h-3 w-3" />
              {worker.portainer_container_ids.length} instance{worker.portainer_container_ids.length !== 1 ? 's' : ''}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <AlertTriangle className="h-3 w-3" />
              No containers
            </span>
          )}
        </div>
      </div>

      {/* Topics */}
      <div>
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
          Subscribed Topics ({worker.topics.length})
        </p>
        {worker.topics.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">No topics assigned</p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {worker.topics.map(t => (
              <span
                key={t}
                className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 pt-1 border-t border-border flex-wrap">
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onEditTopics(worker)}
          aria-label="Edit topics"
        >
          <Tags className="h-3 w-3" /> Edit Topics
        </Button>
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onEdit(worker)}
          aria-label="Edit config"
        >
          <Settings className="h-3 w-3" /> Config
        </Button>
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onRestart(worker)}
          disabled={!hasPortainer}
          aria-label="Restart container"
          title={!hasPortainer ? 'No Portainer container configured' : undefined}
        >
          <RotateCcw className="h-3 w-3" /> Restart
        </Button>
        <Button
          variant="ghost" size="sm" className="h-7 w-7 p-0 ml-auto text-destructive hover:text-destructive"
          onClick={() => onDelete(worker)}
          aria-label="Delete worker"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function WorkerManagement() {
  const [workers, setWorkers] = useState<WorkerAPI[]>([])
  const [loading, setLoading] = useState(true)

  const [addOpen, setAddOpen] = useState(false)
  const [editWorker, setEditWorker] = useState<WorkerAPI | null>(null)
  const [topicWorker, setTopicWorker] = useState<WorkerAPI | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setWorkers(await fetchWorkers())
    } catch {
      toast.error('Failed to load workers')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleRestart = async (worker: WorkerAPI) => {
    if (!confirm(`Restart container for "${worker.name}"? This will briefly interrupt the worker.`)) return
    try {
      await restartWorker(worker.id)
      toast.success(`"${worker.name}" restart triggered`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Restart failed')
    }
  }

  const handleDelete = async (worker: WorkerAPI) => {
    if (!confirm(`Delete worker config "${worker.name}"? This cannot be undone.`)) return
    try {
      await deleteWorker(worker.id)
      setWorkers(prev => prev.filter(w => w.id !== worker.id))
      toast.success(`"${worker.name}" deleted`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const handleSaved = (saved: WorkerAPI) => {
    setWorkers(prev => {
      const existing = prev.find(w => w.id === saved.id)
      return existing
        ? prev.map(w => w.id === saved.id ? saved : w)
        : [...prev, saved]
    })
  }

  const totalWithPortainer = workers.filter(
    w => w.portainer_endpoint_id && w.portainer_container_id
  ).length

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-6">
      {/* Header */}
      <motion.div variants={staggerItem} className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Worker Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure ETL and Broadcast engine topic subscriptions. Topic changes trigger a container restart.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2 h-9">
          <Plus className="h-4 w-4" /> Add Worker
        </Button>
      </motion.div>

      {/* Stat cards */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card px-4 py-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Total Workers</span>
          </div>
          <div className="text-2xl font-bold text-foreground tabular-nums">{workers.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Radio className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Portainer Configured</span>
          </div>
          <div className="text-2xl font-bold text-foreground tabular-nums">{totalWithPortainer}</div>
          <div className="text-xs text-muted-foreground mt-0.5">can auto-restart</div>
        </div>
      </motion.div>

      {/* Worker grid */}
      <motion.div variants={staggerItem}>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-64" />
                <div className="flex gap-1.5">
                  {Array.from({ length: 3 }).map((_, j) => <Skeleton key={j} className="h-5 w-24 rounded" />)}
                </div>
              </div>
            ))}
          </div>
        ) : workers.length === 0 ? (
          <div className="rounded-xl border border-border bg-card py-16 text-center">
            <Cpu className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No workers configured yet.</p>
            <Button variant="outline" className="mt-4 gap-2" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add First Worker
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workers.map(worker => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                onEdit={setEditWorker}
                onEditTopics={setTopicWorker}
                onRestart={handleRestart}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Dialogs */}
      <WorkerFormDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={handleSaved}
      />

      {editWorker && (
        <WorkerFormDialog
          open={!!editWorker}
          onClose={() => setEditWorker(null)}
          initial={editWorker}
          onSaved={w => { handleSaved(w); setEditWorker(null) }}
        />
      )}

      {topicWorker && (
        <TopicPickerDialog
          open={!!topicWorker}
          onClose={() => setTopicWorker(null)}
          worker={topicWorker}
          onSaved={w => { handleSaved(w); setTopicWorker(null) }}
        />
      )}
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -30
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add components/worker-management/WorkerManagement.tsx
git commit -m "feat(workers): add WorkerManagement page component with TopicPickerDialog"
```

---

### Task 6: FE — UX bridge (Data Source shows worker assignment per topic)

**Files:**
- Modify: `template-mgmg-fe/components/data-source/DataSource.tsx`
- Modify: `template-mgmg-fe/components/data-source/TopicManagement.tsx`

**Interfaces:**
- Consumes: `fetchWorkers`, `WorkerAPI` from `@/lib/api/workers` (Task 4)
- Produces: `TopicManagement` now accepts `workers?: WorkerAPI[]` prop; shows WORKER column in topic table with "Consumed by: {name}" badge or "—"

**Design:**
- `DataSource.tsx`: add `workers: WorkerAPI[]` state; fetch workers on mount (silent fail — just empty array); pass to `TopicManagement` as `workers={workers}` prop
- `TopicManagement.tsx`: add `workers?: WorkerAPI[]` prop; build a `Map<string, string>` (topic name → worker name) from workers; add "WORKER" column to the header and each row; show worker name badge (green) or "—" (muted)
- Grid changes from `grid-cols-[1fr_80px_100px_140px]` to `grid-cols-[1fr_80px_100px_180px_140px]`
- IMPORTANT: update BOTH the header div and the body row div with the same grid class

- [ ] **Step 1: Modify `DataSource.tsx`**

Read the full file first. Then make these targeted changes:

**Add import** (after the existing `fetchBrokers, fetchTopics, ...` import line):

```typescript
import { fetchWorkers, type WorkerAPI } from '@/lib/api/workers'
```

**Add workers state** (after the `const [isLoadingTopics, setIsLoadingTopics] = useState(false)` line):

```typescript
const [workers, setWorkers] = useState<WorkerAPI[]>([])
```

**Add workers fetch** (inside the `useEffect` that calls `loadBrokers()`, add after it — or add a new useEffect after the existing ones):

```typescript
  useEffect(() => {
    fetchWorkers().then(setWorkers).catch(() => {/* silent — badges just won't show */})
  }, [])
```

**Pass workers to TopicManagement** — in the JSX where `<TopicManagement` is rendered, add the prop:

```tsx
              <TopicManagement
                topics={topics}
                onTopicsChange={setTopics}
                isLoading={isLoadingTopics}
                onViewInCatalog={handleViewInCatalog}
                workers={workers}
              />
```

- [ ] **Step 2: Modify `TopicManagement.tsx`**

Read the full file first. Then make these targeted changes:

**Add import** at the top (after existing imports):

```typescript
import { type WorkerAPI } from '@/lib/api/workers'
```

**Extend Props interface** — change:

```typescript
interface Props {
  topics: KafkaTopic[]
  onTopicsChange: (topics: KafkaTopic[]) => void
  isLoading?: boolean
  onViewInCatalog?: (topic: KafkaTopic) => void
}
```

To:

```typescript
interface Props {
  topics: KafkaTopic[]
  onTopicsChange: (topics: KafkaTopic[]) => void
  isLoading?: boolean
  onViewInCatalog?: (topic: KafkaTopic) => void
  workers?: WorkerAPI[]
}
```

**Update function signature** — change:

```typescript
export function TopicManagement({ topics, onTopicsChange: _onTopicsChange, isLoading = false, onViewInCatalog }: Props) {
```

To:

```typescript
export function TopicManagement({ topics, onTopicsChange: _onTopicsChange, isLoading = false, onViewInCatalog, workers = [] }: Props) {
```

**Add topicWorkerMap** (after the `const filtered = useMemo(...)` block):

```typescript
  const topicWorkerMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const w of workers) {
      for (const t of w.topics) {
        map.set(t, w.name)
      }
    }
    return map
  }, [workers])
```

**Update TableSkeleton** — change grid from `grid-cols-[1fr_80px_100px_140px]` to `grid-cols-[1fr_80px_100px_180px_140px]` and add a 5th Skeleton:

```tsx
function TableSkeleton() {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-8 mx-auto" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-6 w-28 ml-auto rounded-md" />
        </div>
      ))}
    </div>
  )
}
```

**Update header** — change:

```tsx
        <div className="grid grid-cols-[1fr_80px_100px_140px] gap-3 px-4 py-2.5 bg-muted/30 border-b border-border">
          {['TOPIC', 'PARTITIONS', 'STATUS', ''].map(h => (
```

To:

```tsx
        <div className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-2.5 bg-muted/30 border-b border-border">
          {['TOPIC', 'PARTITIONS', 'STATUS', 'WORKER', ''].map(h => (
```

**Update row** — change:

```tsx
              className="grid grid-cols-[1fr_80px_100px_140px] gap-3 px-4 py-3 border-b ...
```

To:

```tsx
              className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-3 border-b ...
```

And add the worker badge cell **between** the `<TopicStatusBadge />` cell and the Inspect button `<div className="flex justify-end">`:

```tsx
                  <div>
                    {(() => {
                      const workerName = topicWorkerMap.get(topic.name)
                      return workerName ? (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                          {workerName}
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )
                    })()}
                  </div>
```

- [ ] **Step 3: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -20
```

Expected: 0 errors.

- [ ] **Step 4: Verify the column alignment visually**

Start `npm run dev`, navigate to `/data-source` → Topic Management tab. Confirm:
- 5 columns in header: TOPIC | PARTITIONS | STATUS | WORKER | (button)
- Rows align with header
- If workers are configured with topic assignments, the WORKER column shows worker names
- Unassigned topics show "—"

- [ ] **Step 5: Commit**

```bash
git add components/data-source/DataSource.tsx components/data-source/TopicManagement.tsx
git commit -m "feat(workers): add worker assignment badges to Data Source topic list (UX bridge)"
```

---

### Task 7: FE — Page route + Sidebar

**Files:**
- Create: `template-mgmg-fe/app/(dashboard)/workers/page.tsx`
- Modify: `template-mgmg-fe/components/layout/Sidebar.tsx`

**Interfaces:**
- Consumes: `WorkerManagement` from `@/components/worker-management/WorkerManagement` (Task 5)
- Produces: `/workers` route; "Workers" sidebar item (superadminOnly)

- [ ] **Step 1: Create page route**

```tsx
// app/(dashboard)/workers/page.tsx
import { WorkerManagement } from '@/components/worker-management/WorkerManagement'

export default function WorkersPage() {
  return <WorkerManagement />
}
```

- [ ] **Step 2: Modify `Sidebar.tsx` — add Workers nav item**

Read the full file first. The current `navItems` array ends with:

```typescript
  { href: '/user-role',   label: 'User & Role', icon: ShieldCheck, superadminOnly: true },
```

Add `Cpu` to the lucide-react import. Current import line:

```typescript
import { LayoutDashboard, LayoutTemplate, LogOut, Activity, Zap, Database, MonitorPlay, Users, ShieldCheck } from 'lucide-react'
```

Change to:

```typescript
import { LayoutDashboard, LayoutTemplate, LogOut, Activity, Zap, Database, MonitorPlay, Users, ShieldCheck, Cpu } from 'lucide-react'
```

Add Workers item to `navItems` (after the `/user-role` entry):

```typescript
  { href: '/workers',    label: 'Workers',     icon: Cpu,        superadminOnly: true },
```

- [ ] **Step 3: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -20
```

Expected: 0 errors.

- [ ] **Step 4: Build check**

```bash
npm run build 2>&1 | grep -E "error|/workers"
```

Expected: `/workers` listed in the build output, no errors.

- [ ] **Step 5: Manual verification**

Login as `superadmin@bni.co.id` / `superadmin123`:
- Sidebar shows "Workers" item below "User & Role"
- Navigate to `/workers` — page loads, shows "No workers configured yet" with Add Worker button
- Click Add Worker → form dialog opens → fill name/type → Create Worker → card appears
- Click Edit Topics → broker dropdown loads → topics checkboxable → amber warning if Portainer configured
- Navigate to `/data-source` → Topics tab → WORKER column visible → shows "—" for each topic (until workers are assigned)

Login as `maker1@example.com` / `Password123!`:
- "Workers" sidebar item NOT visible
- `/data-source` → Topics tab → WORKER column shows badges if workers assigned

- [ ] **Step 6: Commit**

```bash
git add app/(dashboard)/workers/page.tsx components/layout/Sidebar.tsx
git commit -m "feat(workers): add Workers page route and sidebar nav item (superadmin only)"
```

---

## Self-Review

### 1. Spec Coverage

| Requirement | Task |
|-------------|------|
| Separate menu for Worker Management | T7 — sidebar item + route |
| BE CRUD for workers + topic assignment | T1–T3 |
| Portainer restart on topic change (all instances) | T2 — `update_worker_topics` loops `portainer_container_ids`, restarts each |
| Manual restart endpoint (all instances) | T3 — `POST /workers/{id}/restart` loops all container IDs |
| Worker type: ETL + Broadcast | T1 CHECK constraint, T2 WorkerType literal, T5 WORKER_TYPE_LABELS |
| Multiple container instances per worker config | T1 `portainer_container_ids text[]`; T5 list UI in WorkerFormDialog; card shows N instances count |
| UX bridge: Data Source shows which worker subscribes to each topic | T6 — WORKER column in TopicManagement |
| Restart NOT triggered for non-topic changes | T2 — `update_worker()` never calls PortainerService |
| superadmin-only Workers menu | T7 `superadminOnly: true` |
| All roles can see worker badges on Data Source | T3 seed.py + T6 DataSource fetches workers |

### 2. Placeholder Scan

No TBD, TODO, "implement later", "add appropriate error handling", or "similar to Task N" phrases found.

### 3. Type Consistency

- `WorkerAPI` defined in T4, consumed in T5 (`WorkerCard`, `TopicPickerDialog`), T6 (`TopicManagement.tsx`)
- `WorkerCreatePayload` and `WorkerUpdatePayload` defined in T4, used in T5 `handleSave`
- `WorkerType = 'etl' | 'broadcast'` defined in T4, `WORKER_TYPE_LABELS` keyed by `WorkerType` in T5
- `fetchWorkers()`, `createWorker()`, `updateWorker()`, `updateWorkerTopics()`, `restartWorker()`, `deleteWorker()` all defined in T4 with exact signatures; consumed by T5 and T6
- `fetchBrokers()`, `fetchTopics()`, `BrokerAPI`, `TopicAPI` from `@/lib/api/kafka` — existing exports, used in T5 TopicPickerDialog
- Grid class `grid-cols-[1fr_80px_100px_180px_140px]` used in both header and row body in T6

### 4. Known Limitation

The `topicWorkerMap` in Data Source still uses `Map<string, string>` (topic → one worker name). If two different worker configs (e.g., `etl-engine` AND `broadcast-engine`) both subscribe to the same topic, the badge shows only the last one. This is rare in practice — same-type scaling uses multiple containers within one config row, not multiple config rows. If needed: change `topicWorkerMap` to `Map<string, string[]>` and render multiple badges.

---

## Execution Options

Plan complete and saved to `docs/superpowers/plans/2026-08-27-worker-management.md`.

**1. Subagent-Driven (recommended)** — fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — execute tasks in this session using executing-plans, batch execution with checkpoints
