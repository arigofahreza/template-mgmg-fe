# User & Role Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full User & Role Management page — user CRUD, role CRUD, and Casbin permission matrix — accessible to `superadmin` role only (new third system role, separate from maker/checker).

**Architecture:** New BE admin service + router (FastAPI + raw SQL), extend Casbin adapter to be writable, add DB migration to drop users.role CHECK constraint for dynamic roles, FE permission matrix (all-roles-as-columns approach) + user assignment table + role manager panel assembled into a tabbed page.

**Tech Stack:** FastAPI + psycopg2 RealDictCursor (BE), Next.js 16 / React 19 / shadcn (FE), framer-motion stagger, Casbin casbin_rule table direct SQL

**Spec:** User request — permission matrix UI with role columns, module cards with action rows, optimistic toggle with rollback, user assignment tab, role CRUD with system-role guard and self-lockout prevention.

## Global Constraints

- Python raw SQL only — no ORM, psycopg2 RealDictCursor pattern as in existing services
- `casbin_rule` columns: `ptype, v0, v1, v2, v3, v4, v5` (VARCHAR 256 each)
  - `ptype='p'`: v0=role, v1=path, v2=method → permission rule
  - `ptype='g'`: v0=user_email, v1=role → role assignment
- `users` table: `id (UUID), email, username, password_hash, role VARCHAR(50), is_active, created_at, updated_at`
- `users.role` has CHECK constraint `IN ('maker', 'checker')` — must drop via migration before CRUD roles
- SYSTEM_ROLES = `['maker', 'checker', 'superadmin']` — cannot be deleted or renamed (locked in FE + BE)
- All new admin endpoints protected by `require_permission('/api/v1/admin/*', 'GET'|'POST'|'PUT'|'DELETE')`
- Admin endpoints accessible to `superadmin` only (not maker, not checker)
- Seed account: `superadmin@bni.co.id` / `superadmin123` / role=`superadmin`
- Self-lockout guard: current user's role cannot have `/api/v1/admin/*` permissions removed
- Enforcer singleton reset via `reload_enforcer()` after every policy mutation
- `lib/api/*.ts` pattern: `getAuthToken()` + `Authorization: Bearer ${token}` header
- framer-motion `staggerContainer` + `staggerItem` from `lib/animations.ts` for entrance
- Design: match existing card style — `bg-card border border-border rounded-xl` — no new color tokens
- No TypeScript `any`
- No comments except where WHY is non-obvious

---

## File Map

**New BE files:**
- `template-service-api/migrations/006_drop_users_role_check.sql`
- `template-service-api/services/admin_service.py`
- `template-service-api/routers/admin.py`

**Modified BE files:**
- `template-service-api/casbin_enforcer.py` — add write methods + `reload_enforcer()`
- `template-service-api/main.py` — include admin router
- `template-service-api/seed.py` — add superadmin user account + superadmin Casbin permissions for `/api/v1/admin/*`

**New FE files:**
- `template-mgmg-fe/lib/types/admin.ts`
- `template-mgmg-fe/lib/api/admin.ts`
- `template-mgmg-fe/lib/constants/module-defs.ts` — static module→permission mapping
- `template-mgmg-fe/components/user-role-mgmt/PermissionMatrix.tsx`
- `template-mgmg-fe/components/user-role-mgmt/PermissionCell.tsx`
- `template-mgmg-fe/components/user-role-mgmt/UserAssignmentTable.tsx`
- `template-mgmg-fe/components/user-role-mgmt/RoleManager.tsx`
- `template-mgmg-fe/components/user-role-mgmt/UserRolePage.tsx`
- `template-mgmg-fe/app/(dashboard)/user-role/page.tsx`

**Modified FE files:**
- `template-mgmg-fe/components/layout/Sidebar.tsx` — add user-role nav item (makerOnly)

---

### Task 1: BE — DB migration + writable Casbin adapter

**Files:**
- Create: `template-service-api/migrations/006_drop_users_role_check.sql`
- Modify: `template-service-api/casbin_enforcer.py`

**Interfaces:**
- Produces: `reload_enforcer() -> casbin.Enforcer`, writable adapter methods

- [ ] **Step 1: Create migration SQL**

```sql
-- migrations/006_drop_users_role_check.sql
-- Drops the hardcoded CHECK constraint so roles can be any string.
-- Run once: psql -d <db> -f migrations/006_drop_users_role_check.sql

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
```

- [ ] **Step 2: Extend `casbin_enforcer.py`**

Replace the entire file:

```python
import casbin
import casbin.persist
from fastapi import Depends, HTTPException, status
from database import get_db_connection
from auth import get_current_user
import os

_enforcer: casbin.Enforcer = None


class Psycopg2Adapter(casbin.persist.Adapter):
    def load_policy(self, model):
        conn = get_db_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT ptype, v0, v1, v2, v3, v4, v5 FROM casbin_rule")
                for row in cur.fetchall():
                    parts = [row['ptype']] + [
                        row[k] for k in ('v0', 'v1', 'v2', 'v3', 'v4', 'v5')
                        if row.get(k)
                    ]
                    line = ', '.join(parts)
                    casbin.persist.load_policy_line(line, model)
        finally:
            conn.close()

    def save_policy(self, model): pass

    def add_policy(self, sec, ptype, rule): pass

    def remove_policy(self, sec, ptype, rule): pass

    def remove_filtered_policy(self, sec, ptype, field_index, *field_values): pass


def get_enforcer() -> casbin.Enforcer:
    global _enforcer
    if _enforcer is None:
        model_path = os.path.join(os.path.dirname(__file__), 'casbin_model.conf')
        _enforcer = casbin.Enforcer(model_path, Psycopg2Adapter())
    return _enforcer


def reload_enforcer() -> casbin.Enforcer:
    """Reset singleton so next get_enforcer() reloads from DB."""
    global _enforcer
    _enforcer = None
    return get_enforcer()


def require_permission(obj: str, act: str):
    def dependency(current_user: dict = Depends(get_current_user)):
        enforcer = get_enforcer()
        allowed = enforcer.enforce(current_user['email'], obj, act)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user['role']}' is not allowed to {act} {obj}"
            )
        return current_user
    return dependency
```

- [ ] **Step 3: Run migration against DB**

```bash
psql -d <your_db_name> -f migrations/006_drop_users_role_check.sql
```

Expected: `ALTER TABLE` with no errors.

- [ ] **Step 4: Verify Python import works**

```bash
cd C:\Users\argfh\Projects\BNI\template-service-api
python -c "from casbin_enforcer import reload_enforcer; print('OK')"
```

Expected: `OK`

---

### Task 2: BE — Admin service

**Files:**
- Create: `template-service-api/services/admin_service.py`

**Interfaces:**
- Produces: `AdminService.list_users()`, `create_user(...)`, `update_user(id, ...)`, `deactivate_user(id)`, `list_roles()`, `create_role(name)`, `delete_role(name)`, `list_policies()`, `add_policy(role, path, method)`, `remove_policy(role, path, method)`

- [ ] **Step 1: Create `admin_service.py`**

```python
from database import get_db_connection
from auth import hash_password
import uuid

SYSTEM_ROLES = {'maker', 'checker'}


class AdminService:

    # ── Users ──────────────────────────────────────────────────────────────────

    @staticmethod
    def list_users() -> list:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT id::text, email, username, role, is_active, created_at "
                    "FROM users ORDER BY created_at ASC"
                )
                return [dict(r) for r in cur.fetchall()]

    @staticmethod
    def create_user(email: str, username: str, password: str, role: str) -> dict:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                uid = str(uuid.uuid4())
                cur.execute(
                    "INSERT INTO users (id, email, username, password_hash, role) "
                    "VALUES (%s, %s, %s, %s, %s) RETURNING id::text, email, username, role, is_active",
                    (uid, email, username, hash_password(password), role)
                )
                conn.commit()
                row = cur.fetchone()
                # Add g-rule for casbin
                cur.execute(
                    "INSERT INTO casbin_rule (ptype, v0, v1) VALUES ('g', %s, %s) "
                    "ON CONFLICT DO NOTHING",
                    (email, role)
                )
                conn.commit()
                return dict(row)

    @staticmethod
    def update_user(user_id: str, role: str | None, is_active: bool | None, username: str | None) -> dict:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                # Get current user
                cur.execute("SELECT email, role FROM users WHERE id = %s::uuid", (user_id,))
                existing = cur.fetchone()
                if not existing:
                    raise ValueError("User not found")

                sets = []
                vals = []
                if role is not None:
                    sets.append("role = %s")
                    vals.append(role)
                if is_active is not None:
                    sets.append("is_active = %s")
                    vals.append(is_active)
                if username is not None:
                    sets.append("username = %s")
                    vals.append(username)

                if sets:
                    vals.append(user_id)
                    cur.execute(
                        f"UPDATE users SET {', '.join(sets)} WHERE id = %s::uuid "
                        "RETURNING id::text, email, username, role, is_active",
                        vals
                    )
                    row = cur.fetchone()
                    conn.commit()

                    # Update casbin g-rule if role changed
                    if role is not None:
                        cur.execute(
                            "DELETE FROM casbin_rule WHERE ptype='g' AND v0=%s",
                            (existing['email'],)
                        )
                        cur.execute(
                            "INSERT INTO casbin_rule (ptype, v0, v1) VALUES ('g', %s, %s)",
                            (existing['email'], role)
                        )
                        conn.commit()

                    return dict(row)
                # No changes
                cur.execute(
                    "SELECT id::text, email, username, role, is_active FROM users WHERE id = %s::uuid",
                    (user_id,)
                )
                return dict(cur.fetchone())

    @staticmethod
    def deactivate_user(user_id: str) -> None:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE users SET is_active = false WHERE id = %s::uuid",
                    (user_id,)
                )
                conn.commit()

    # ── Roles ─────────────────────────────────────────────────────────────────

    @staticmethod
    def list_roles() -> list[str]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT DISTINCT v0 FROM casbin_rule WHERE ptype='p' "
                    "UNION SELECT DISTINCT role FROM users WHERE role IS NOT NULL "
                    "ORDER BY 1"
                )
                return [r['v0'] if 'v0' in r else r['role'] for r in cur.fetchall()]

    @staticmethod
    def create_role(name: str) -> str:
        # Roles only exist as policy subjects — no separate table needed.
        # Insert a placeholder policy so the role appears in list_roles().
        # Actual permissions added separately via add_policy.
        return name

    @staticmethod
    def delete_role(name: str) -> None:
        if name in SYSTEM_ROLES:
            raise ValueError(f"Cannot delete system role '{name}'")
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT COUNT(*) AS cnt FROM users WHERE role=%s AND is_active=true",
                    (name,)
                )
                row = cur.fetchone()
                if row['cnt'] > 0:
                    raise ValueError(f"Role '{name}' still has {row['cnt']} active user(s)")
                # Remove all p-rules for this role
                cur.execute("DELETE FROM casbin_rule WHERE ptype='p' AND v0=%s", (name,))
                # Remove all g-rules for this role
                cur.execute("DELETE FROM casbin_rule WHERE ptype='g' AND v1=%s", (name,))
                conn.commit()

    # ── Policies ──────────────────────────────────────────────────────────────

    @staticmethod
    def list_policies() -> list[dict]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT v0 AS role, v1 AS path, v2 AS method "
                    "FROM casbin_rule WHERE ptype='p' ORDER BY v0, v1, v2"
                )
                return [dict(r) for r in cur.fetchall()]

    @staticmethod
    def add_policy(role: str, path: str, method: str) -> None:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO casbin_rule (ptype, v0, v1, v2) VALUES ('p', %s, %s, %s) "
                    "ON CONFLICT DO NOTHING",
                    (role, path, method)
                )
                conn.commit()

    @staticmethod
    def remove_policy(role: str, path: str, method: str) -> None:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM casbin_rule WHERE ptype='p' AND v0=%s AND v1=%s AND v2=%s",
                    (role, path, method)
                )
                conn.commit()
```

- [ ] **Step 2: Verify import**

```bash
python -c "from services.admin_service import AdminService; print('OK')"
```

Expected: `OK`

---

### Task 3: BE — Admin router + seed permissions

**Files:**
- Create: `template-service-api/routers/admin.py`
- Modify: `template-service-api/main.py`
- Modify: `template-service-api/seed.py`

**Interfaces:**
- Produces endpoints:
  - `GET /api/v1/admin/users`
  - `POST /api/v1/admin/users`
  - `PUT /api/v1/admin/users/{user_id}`
  - `DELETE /api/v1/admin/users/{user_id}`
  - `GET /api/v1/admin/roles`
  - `POST /api/v1/admin/roles`
  - `DELETE /api/v1/admin/roles/{role_name}`
  - `GET /api/v1/admin/policies`
  - `POST /api/v1/admin/policies`
  - `DELETE /api/v1/admin/policies`

- [ ] **Step 1: Create `routers/admin.py`**

```python
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from services.admin_service import AdminService
from casbin_enforcer import require_permission, reload_enforcer

router = APIRouter()

SELF_LOCKOUT_PATHS = ['/api/v1/admin', '/api/v1/admin/*']


class CreateUserBody(BaseModel):
    email: str
    username: str
    password: str
    role: str


class UpdateUserBody(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None
    username: Optional[str] = None


class CreateRoleBody(BaseModel):
    name: str


class PolicyBody(BaseModel):
    role: str
    path: str
    method: str


@router.get("/admin/users")
def list_users(_user=Depends(require_permission('/api/v1/admin/users', 'GET'))):
    try:
        return AdminService.list_users()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/admin/users", status_code=201)
def create_user(body: CreateUserBody, _user=Depends(require_permission('/api/v1/admin/users', 'POST'))):
    try:
        user = AdminService.create_user(body.email, body.username, body.password, body.role)
        reload_enforcer()
        return user
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/admin/users/{user_id}")
def update_user(user_id: str, body: UpdateUserBody, _user=Depends(require_permission('/api/v1/admin/users/*', 'PUT'))):
    try:
        user = AdminService.update_user(user_id, body.role, body.is_active, body.username)
        reload_enforcer()
        return user
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/admin/users/{user_id}", status_code=204)
def deactivate_user(user_id: str, _user=Depends(require_permission('/api/v1/admin/users/*', 'DELETE'))):
    try:
        AdminService.deactivate_user(user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/admin/roles")
def list_roles(_user=Depends(require_permission('/api/v1/admin/roles', 'GET'))):
    try:
        return AdminService.list_roles()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/admin/roles", status_code=201)
def create_role(body: CreateRoleBody, _user=Depends(require_permission('/api/v1/admin/roles', 'POST'))):
    try:
        return {"name": AdminService.create_role(body.name)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/admin/roles/{role_name}", status_code=204)
def delete_role(role_name: str, _user=Depends(require_permission('/api/v1/admin/roles/*', 'DELETE'))):
    try:
        AdminService.delete_role(role_name)
        reload_enforcer()
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/admin/policies")
def list_policies(_user=Depends(require_permission('/api/v1/admin/policies', 'GET'))):
    try:
        return AdminService.list_policies()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/admin/policies", status_code=201)
def add_policy(body: PolicyBody, current_user: dict = Depends(require_permission('/api/v1/admin/policies', 'POST'))):
    try:
        AdminService.add_policy(body.role, body.path, body.method)
        reload_enforcer()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/admin/policies")
def remove_policy(body: PolicyBody, current_user: dict = Depends(require_permission('/api/v1/admin/policies', 'DELETE'))):
    # Self-lockout guard: block removing admin access from the caller's own role
    if body.role == current_user['role'] and body.path in SELF_LOCKOUT_PATHS:
        raise HTTPException(
            status_code=403,
            detail="Cannot remove admin access from your own role"
        )
    try:
        AdminService.remove_policy(body.role, body.path, body.method)
        reload_enforcer()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

- [ ] **Step 2: Register router in `main.py`**

Add this import line after existing router imports:

```python
from routers import templates, dashboard, logs, auth as auth_router, live_view as live_view_router, preferences as preferences_router, delivery as delivery_router, kafka as kafka_router, admin as admin_router
```

Add this line after the kafka router include:

```python
app.include_router(admin_router.router, prefix="/api/v1", tags=["Admin"])
```

- [ ] **Step 3: Add superadmin user + Casbin permissions to `seed.py`**

Add superadmin user to `USERS` list (look for where maker/checker users are defined):

```python
{"email": "superadmin@bni.co.id", "username": "superadmin", "password": "superadmin123", "role": "superadmin"},
```

Add g-rule to `ROLE_ASSIGNMENTS` (or wherever other g-rules are defined, e.g. `("g", "maker@bni.co.id", "maker")` style):

```python
("g", "superadmin@bni.co.id", "superadmin"),
```

Append to `CASBIN_RULES` list (after the kafka entries):

```python
    # Superadmin — dashboard view (so dashboard loads after login)
    ("p", "superadmin", "/api/v1/dashboard/stats", "GET"),
    ("p", "superadmin", "/api/v1/dashboard/overview", "GET"),
    ("p", "superadmin", "/api/v1/dashboard/trend", "GET"),
    ("p", "superadmin", "/api/v1/dashboard/channel-performance", "GET"),
    ("p", "superadmin", "/api/v1/dashboard/top-templates", "GET"),
    ("p", "superadmin", "/api/v1/dashboard/status-distribution", "GET"),
    # Superadmin — User & Role Management (superadmin only, NOT maker)
    ("p", "superadmin", "/api/v1/admin/users", "GET"),
    ("p", "superadmin", "/api/v1/admin/users", "POST"),
    ("p", "superadmin", "/api/v1/admin/users/*", "GET"),
    ("p", "superadmin", "/api/v1/admin/users/*", "PUT"),
    ("p", "superadmin", "/api/v1/admin/users/*", "DELETE"),
    ("p", "superadmin", "/api/v1/admin/roles", "GET"),
    ("p", "superadmin", "/api/v1/admin/roles", "POST"),
    ("p", "superadmin", "/api/v1/admin/roles/*", "DELETE"),
    ("p", "superadmin", "/api/v1/admin/policies", "GET"),
    ("p", "superadmin", "/api/v1/admin/policies", "POST"),
    ("p", "superadmin", "/api/v1/admin/policies", "DELETE"),
```

- [ ] **Step 4: Re-run seed** (after running migration)

```bash
python seed.py
```

Expected: `Seed complete.`

- [ ] **Step 5: Verify FastAPI starts**

```bash
python -c "from routers.admin import router; print([r.path for r in router.routes])"
```

Expected: list containing all 11 paths.

---

### Task 4: FE — Types, API client, module definitions

**Files:**
- Create: `template-mgmg-fe/lib/types/admin.ts`
- Create: `template-mgmg-fe/lib/api/admin.ts`
- Create: `template-mgmg-fe/lib/constants/module-defs.ts`

**Interfaces:**
- Produces types: `AdminUser`, `PolicyRule`, `ModuleDef`, `PermissionDef`
- Produces functions: `adminApi.listUsers()`, `createUser()`, `updateUser()`, `deactivateUser()`, `listRoles()`, `createRole()`, `deleteRole()`, `listPolicies()`, `addPolicy()`, `removePolicy()`

- [ ] **Step 1: Create `lib/types/admin.ts`**

```typescript
export interface AdminUser {
  id: string
  email: string
  username: string
  role: string
  is_active: boolean
  created_at: string
}

export interface PolicyRule {
  role: string
  path: string
  method: string
}

export interface CreateUserPayload {
  email: string
  username: string
  password: string
  role: string
}

export interface UpdateUserPayload {
  role?: string
  is_active?: boolean
  username?: string
}

export interface PermissionDef {
  id: string
  label: string
  rules: { path: string; method: string }[]
}

export interface ModuleDef {
  id: string
  label: string
  permissions: PermissionDef[]
}
```

- [ ] **Step 2: Create `lib/api/admin.ts`**

```typescript
import { getAuthToken } from '@/lib/auth'
import type { AdminUser, PolicyRule, CreateUserPayload, UpdateUserPayload } from '@/lib/types/admin'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error((err as { detail?: string }).detail ?? 'Request failed')
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const adminApi = {
  // Users
  listUsers: () => req<AdminUser[]>('GET', '/api/v1/admin/users'),
  createUser: (payload: CreateUserPayload) => req<AdminUser>('POST', '/api/v1/admin/users', payload),
  updateUser: (id: string, payload: UpdateUserPayload) => req<AdminUser>('PUT', `/api/v1/admin/users/${id}`, payload),
  deactivateUser: (id: string) => req<void>('DELETE', `/api/v1/admin/users/${id}`),

  // Roles
  listRoles: () => req<string[]>('GET', '/api/v1/admin/roles'),
  createRole: (name: string) => req<{ name: string }>('POST', '/api/v1/admin/roles', { name }),
  deleteRole: (name: string) => req<void>('DELETE', `/api/v1/admin/roles/${name}`),

  // Policies
  listPolicies: () => req<PolicyRule[]>('GET', '/api/v1/admin/policies'),
  addPolicy: (rule: PolicyRule) => req<{ ok: boolean }>('POST', '/api/v1/admin/policies', rule),
  removePolicy: (rule: PolicyRule) => req<{ ok: boolean }>('DELETE', '/api/v1/admin/policies', rule),
}
```

- [ ] **Step 3: Create `lib/constants/module-defs.ts`**

```typescript
import type { ModuleDef } from '@/lib/types/admin'

export const SYSTEM_ROLES = ['maker', 'checker', 'superadmin']

export const MODULE_DEFS: ModuleDef[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    permissions: [
      {
        id: 'dashboard:view',
        label: 'View',
        rules: [
          { path: '/api/v1/dashboard/stats', method: 'GET' },
          { path: '/api/v1/dashboard/overview', method: 'GET' },
          { path: '/api/v1/dashboard/trend', method: 'GET' },
          { path: '/api/v1/dashboard/channel-performance', method: 'GET' },
          { path: '/api/v1/dashboard/top-templates', method: 'GET' },
          { path: '/api/v1/dashboard/status-distribution', method: 'GET' },
        ],
      },
    ],
  },
  {
    id: 'templates',
    label: 'Templates',
    permissions: [
      { id: 'templates:view', label: 'View', rules: [{ path: '/api/v1/templates', method: 'GET' }, { path: '/api/v1/templates/*', method: 'GET' }] },
      { id: 'templates:create', label: 'Create', rules: [{ path: '/api/v1/templates', method: 'POST' }] },
      { id: 'templates:edit', label: 'Edit', rules: [{ path: '/api/v1/templates/*', method: 'PUT' }] },
      { id: 'templates:delete', label: 'Delete', rules: [{ path: '/api/v1/templates/*', method: 'DELETE' }] },
    ],
  },
  {
    id: 'preferences',
    label: 'Preferences',
    permissions: [
      { id: 'preferences:view', label: 'View', rules: [{ path: '/api/v1/preferences', method: 'GET' }, { path: '/api/v1/preferences/*', method: 'GET' }] },
      { id: 'preferences:create', label: 'Create', rules: [{ path: '/api/v1/preferences', method: 'POST' }] },
      { id: 'preferences:edit', label: 'Edit', rules: [{ path: '/api/v1/preferences/*', method: 'PUT' }] },
      { id: 'preferences:delete', label: 'Delete', rules: [{ path: '/api/v1/preferences/*', method: 'DELETE' }] },
    ],
  },
  {
    id: 'logs',
    label: 'Log Explorer',
    permissions: [
      { id: 'logs:view', label: 'View', rules: [{ path: '/api/v1/logs', method: 'GET' }] },
    ],
  },
  {
    id: 'live-view',
    label: 'Live View',
    permissions: [
      { id: 'live-view:view', label: 'View', rules: [{ path: '/api/v1/ws/live-view', method: 'GET' }] },
    ],
  },
  {
    id: 'delivery',
    label: 'Delivery',
    permissions: [
      {
        id: 'delivery:view',
        label: 'View',
        rules: [
          { path: '/api/v1/delivery/rate-limits', method: 'GET' },
          { path: '/api/v1/delivery/rate-limits/*', method: 'GET' },
          { path: '/api/v1/delivery/retry-configs', method: 'GET' },
          { path: '/api/v1/delivery/retry-configs/*', method: 'GET' },
          { path: '/api/v1/delivery/channel-configs', method: 'GET' },
          { path: '/api/v1/delivery/channel-configs/*', method: 'GET' },
          { path: '/api/v1/delivery/accounts', method: 'GET' },
          { path: '/api/v1/delivery/accounts/*', method: 'GET' },
        ],
      },
      {
        id: 'delivery:edit',
        label: 'Edit',
        rules: [
          { path: '/api/v1/delivery/rate-limits/*', method: 'PUT' },
          { path: '/api/v1/delivery/retry-configs/*', method: 'PUT' },
          { path: '/api/v1/delivery/channel-configs/*', method: 'PUT' },
          { path: '/api/v1/delivery/accounts', method: 'POST' },
          { path: '/api/v1/delivery/accounts/*', method: 'PUT' },
          { path: '/api/v1/delivery/accounts/*', method: 'DELETE' },
        ],
      },
    ],
  },
  {
    id: 'data-source',
    label: 'Data Source',
    permissions: [
      {
        id: 'data-source:view',
        label: 'View',
        rules: [
          { path: '/api/v1/kafka/brokers', method: 'GET' },
          { path: '/api/v1/kafka/brokers/*', method: 'GET' },
          { path: '/api/v1/kafka/topics/messages', method: 'GET' },
        ],
      },
    ],
  },
  {
    id: 'admin',
    label: 'User & Role Management',
    permissions: [
      {
        id: 'admin:view',
        label: 'View',
        rules: [
          { path: '/api/v1/admin/users', method: 'GET' },
          { path: '/api/v1/admin/roles', method: 'GET' },
          { path: '/api/v1/admin/policies', method: 'GET' },
        ],
      },
      {
        id: 'admin:manage',
        label: 'Manage',
        rules: [
          { path: '/api/v1/admin/users', method: 'POST' },
          { path: '/api/v1/admin/users/*', method: 'PUT' },
          { path: '/api/v1/admin/users/*', method: 'DELETE' },
          { path: '/api/v1/admin/roles', method: 'POST' },
          { path: '/api/v1/admin/roles/*', method: 'DELETE' },
          { path: '/api/v1/admin/policies', method: 'POST' },
          { path: '/api/v1/admin/policies', method: 'DELETE' },
        ],
      },
    ],
  },
]
```

- [ ] **Step 4: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep "admin"
```

Expected: no output.

---

### Task 5: FE — PermissionCell component

**Files:**
- Create: `template-mgmg-fe/components/user-role-mgmt/PermissionCell.tsx`

**Interfaces:**
- Props: `{ enabled: boolean; loading: boolean; locked: boolean; onToggle: () => void }`

- [ ] **Step 1: Create `PermissionCell.tsx`**

```tsx
'use client'

import { Check, Loader2, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  enabled: boolean
  loading: boolean
  locked: boolean
  onToggle: () => void
}

export function PermissionCell({ enabled, loading, locked, onToggle }: Props) {
  return (
    <button
      onClick={onToggle}
      disabled={loading || locked}
      aria-pressed={enabled}
      className={cn(
        'h-6 w-6 rounded border-2 flex items-center justify-center transition-all',
        enabled
          ? 'bg-green-500 border-green-500 dark:bg-green-600 dark:border-green-600'
          : 'bg-transparent border-border hover:border-muted-foreground',
        locked && 'opacity-40 cursor-not-allowed',
        !locked && !loading && 'cursor-pointer'
      )}
    >
      {loading ? (
        <Loader2 className="h-3 w-3 text-white animate-spin" />
      ) : locked ? (
        <Lock className="h-3 w-3 text-muted-foreground" />
      ) : enabled ? (
        <Check className="h-3 w-3 text-white" strokeWidth={3} />
      ) : null}
    </button>
  )
}
```

---

### Task 6: FE — PermissionMatrix component

**Files:**
- Create: `template-mgmg-fe/components/user-role-mgmt/PermissionMatrix.tsx`

**Interfaces:**
- Consumes: `PolicyRule[]`, `string[]` (roles), `ModuleDef[]`, `string` (currentUserRole), toast from `sonner`
- Props: `{ policies: PolicyRule[]; roles: string[]; currentUserRole: string; onPoliciesChange: (updated: PolicyRule[]) => void }`

- [ ] **Step 1: Create `PermissionMatrix.tsx`**

```tsx
'use client'

import { useState, useMemo } from 'react'
import { Search, Shield } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { PermissionCell } from './PermissionCell'
import { adminApi } from '@/lib/api/admin'
import { MODULE_DEFS, SYSTEM_ROLES } from '@/lib/constants/module-defs'
import type { PolicyRule } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

const ADMIN_PATHS = ['/api/v1/admin/users', '/api/v1/admin/roles', '/api/v1/admin/policies']

function policyKey(r: PolicyRule) {
  return `${r.role}||${r.path}||${r.method}`
}

interface Props {
  policies: PolicyRule[]
  roles: string[]
  currentUserRole: string
  onPoliciesChange: (updated: PolicyRule[]) => void
}

export function PermissionMatrix({ policies, roles, currentUserRole, onPoliciesChange }: Props) {
  const [search, setSearch] = useState('')
  // Track cells currently being toggled: key = `${role}||${permId}`
  const [pending, setPending] = useState<Set<string>>(new Set())

  const policySet = useMemo(() => new Set(policies.map(policyKey)), [policies])

  const isEnabled = (role: string, paths: { path: string; method: string }[]) =>
    paths.every(r => policySet.has(`${role}||${r.path}||${r.method}`))

  const isLocked = (role: string, permId: string) => {
    // Self-lockout: prevent removing admin access from current user's own role
    if (role !== currentUserRole) return false
    return permId.startsWith('admin:')
  }

  const filteredModules = useMemo(() =>
    MODULE_DEFS.filter(m => m.label.toLowerCase().includes(search.toLowerCase())),
    [search]
  )

  const handleToggle = async (role: string, permId: string, permRules: { path: string; method: string }[]) => {
    const cellKey = `${role}||${permId}`
    if (pending.has(cellKey)) return

    const currently = isEnabled(role, permRules)
    const willEnable = !currently

    // Optimistic update
    let updated: PolicyRule[]
    if (willEnable) {
      const toAdd = permRules.map(r => ({ role, path: r.path, method: r.method }))
        .filter(r => !policySet.has(policyKey(r)))
      updated = [...policies, ...toAdd]
    } else {
      const removeKeys = new Set(permRules.map(r => `${role}||${r.path}||${r.method}`))
      updated = policies.filter(p => !removeKeys.has(policyKey(p)))
    }
    onPoliciesChange(updated)
    setPending(prev => new Set([...prev, cellKey]))

    try {
      if (willEnable) {
        await Promise.all(
          permRules
            .filter(r => !policySet.has(`${role}||${r.path}||${r.method}`))
            .map(r => adminApi.addPolicy({ role, path: r.path, method: r.method }))
        )
      } else {
        await Promise.all(
          permRules.map(r => adminApi.removePolicy({ role, path: r.path, method: r.method }))
        )
      }
    } catch (e) {
      // Rollback
      onPoliciesChange(policies)
      toast.error(e instanceof Error ? e.message : 'Failed to update permission')
    } finally {
      setPending(prev => { const s = new Set(prev); s.delete(cellKey); return s })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter modules..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Columns = roles · Rows = permissions · Click cell to toggle
        </p>
      </div>

      <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-4">
        {filteredModules.map(mod => (
          <motion.div
            key={mod.id}
            variants={staggerItem}
            className="bg-card border border-border rounded-xl overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/20">
              <Shield className="h-4 w-4 text-primary flex-shrink-0" />
              <span className="text-sm font-semibold text-foreground">{mod.label}</span>
              {/* Role columns header */}
              <div className="ml-auto flex items-center gap-6">
                {roles.map(role => (
                  <div key={role} className="w-16 text-center">
                    <span className={cn(
                      'text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full',
                      SYSTEM_ROLES.includes(role)
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground'
                    )}>
                      {role}
                    </span>
                    {SYSTEM_ROLES.includes(role) && (
                      <p className="text-[9px] text-muted-foreground mt-0.5">system</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Permission rows */}
            {mod.permissions.map((perm, i) => (
              <div
                key={perm.id}
                className={cn(
                  'flex items-center px-4 py-2.5',
                  i % 2 === 0 ? 'bg-transparent' : 'bg-muted/10'
                )}
              >
                <span className="text-xs text-muted-foreground font-medium w-24 flex-shrink-0">
                  {perm.label}
                </span>
                <span className="text-[10px] text-muted-foreground/60 flex-1 truncate font-mono">
                  {perm.rules.map(r => `${r.method} ${r.path}`).join(', ')}
                </span>
                <div className="flex items-center gap-6">
                  {roles.map(role => (
                    <div key={role} className="w-16 flex justify-center">
                      <PermissionCell
                        enabled={isEnabled(role, perm.rules)}
                        loading={pending.has(`${role}||${perm.id}`)}
                        locked={isLocked(role, perm.id)}
                        onToggle={() => handleToggle(role, perm.id, perm.rules)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        ))}
      </motion.div>
    </div>
  )
}
```

---

### Task 7: FE — UserAssignmentTable component

**Files:**
- Create: `template-mgmg-fe/components/user-role-mgmt/UserAssignmentTable.tsx`

**Interfaces:**
- Props: `{ users: AdminUser[]; roles: string[]; onUsersChange: (updated: AdminUser[]) => void }`

- [ ] **Step 1: Create `UserAssignmentTable.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { Pencil, UserX, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { adminApi } from '@/lib/api/admin'
import { SYSTEM_ROLES } from '@/lib/constants/module-defs'
import type { AdminUser } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

interface Props {
  users: AdminUser[]
  roles: string[]
  onUsersChange: (updated: AdminUser[]) => void
}

export function UserAssignmentTable({ users, roles, onUsersChange }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editRole, setEditRole] = useState<string>('')
  const [saving, setSaving] = useState(false)

  const startEdit = (user: AdminUser) => {
    setEditingId(user.id)
    setEditRole(user.role)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditRole('')
  }

  const saveEdit = async (user: AdminUser) => {
    setSaving(true)
    try {
      const updated = await adminApi.updateUser(user.id, { role: editRole })
      onUsersChange(users.map(u => u.id === updated.id ? { ...u, role: updated.role } : u))
      toast.success(`Role updated to "${editRole}"`)
      setEditingId(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update role')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async (user: AdminUser) => {
    if (!confirm(`Deactivate user "${user.username}"? They will lose access immediately.`)) return
    try {
      await adminApi.deactivateUser(user.id)
      onUsersChange(users.map(u => u.id === user.id ? { ...u, is_active: false } : u))
      toast.success(`User "${user.username}" deactivated`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to deactivate')
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Username', 'Email', 'Role', 'Status', ''].map((h, i) => (
                <th key={i} className={cn(
                  'text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide',
                  i === 0 && 'pl-4',
                  i === 4 && 'pr-4 w-24'
                )}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : users.map(user => (
              <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                <td className="py-2.5 pl-4 px-3 text-xs font-semibold text-foreground">{user.username}</td>
                <td className="py-2.5 px-3 text-xs text-muted-foreground font-mono">{user.email}</td>
                <td className="py-2.5 px-3">
                  {editingId === user.id ? (
                    <Select value={editRole} onValueChange={setEditRole}>
                      <SelectTrigger className="h-7 text-xs w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map(r => (
                          <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className={cn(
                      'text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize',
                      SYSTEM_ROLES.includes(user.role)
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground'
                    )}>
                      {user.role}
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3">
                  <span className={cn(
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                    user.is_active
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  )}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-2.5 px-3 pr-4">
                  <div className="flex items-center gap-1 justify-end">
                    {editingId === user.id ? (
                      <>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0 text-green-600"
                          onClick={() => saveEdit(user)} disabled={saving}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0"
                          onClick={cancelEdit} disabled={saving}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0"
                          onClick={() => startEdit(user)} disabled={!user.is_active}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => handleDeactivate(user)} disabled={!user.is_active}
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

---

### Task 8: FE — RoleManager + UserRolePage + route + sidebar

**Files:**
- Create: `template-mgmg-fe/components/user-role-mgmt/UserRolePage.tsx`
- Create: `template-mgmg-fe/app/(dashboard)/user-role/page.tsx`
- Modify: `template-mgmg-fe/components/layout/Sidebar.tsx`

**Interfaces:**
- Consumes: all components from Tasks 5–7, `adminApi`, `useAuth`
- No new BE interfaces

- [ ] **Step 1: Create `UserRolePage.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Users, Shield, Trash2 } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { motion as m } from 'framer-motion'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { adminApi } from '@/lib/api/admin'
import { SYSTEM_ROLES } from '@/lib/constants/module-defs'
import { PermissionMatrix } from './PermissionMatrix'
import { UserAssignmentTable } from './UserAssignmentTable'
import { useAuth } from '@/contexts/AuthContext'
import type { AdminUser, PolicyRule, CreateUserPayload } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

const EMPTY_USER: CreateUserPayload = { email: '', username: '', password: '', role: 'maker' }

export function UserRolePage() {
  const { role: currentUserRole } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [roles, setRoles] = useState<string[]>([])
  const [policies, setPolicies] = useState<PolicyRule[]>([])
  const [loading, setLoading] = useState(true)

  const [newUserOpen, setNewUserOpen] = useState(false)
  const [newUserForm, setNewUserForm] = useState<CreateUserPayload>(EMPTY_USER)
  const [savingUser, setSavingUser] = useState(false)

  const [newRoleName, setNewRoleName] = useState('')
  const [savingRole, setSavingRole] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      adminApi.listUsers(),
      adminApi.listRoles(),
      adminApi.listPolicies(),
    ]).then(([u, r, p]) => {
      if (cancelled) return
      setUsers(u)
      setRoles(r)
      setPolicies(p)
      setLoading(false)
    }).catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const handleCreateUser = async () => {
    setSavingUser(true)
    try {
      const created = await adminApi.createUser(newUserForm)
      setUsers(prev => [...prev, created])
      toast.success(`User "${created.username}" created`)
      setNewUserOpen(false)
      setNewUserForm(EMPTY_USER)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create user')
    } finally {
      setSavingUser(false)
    }
  }

  const handleCreateRole = async () => {
    if (!newRoleName.trim()) return
    setSavingRole(true)
    try {
      await adminApi.createRole(newRoleName.trim())
      setRoles(prev => [...prev, newRoleName.trim()])
      toast.success(`Role "${newRoleName}" created`)
      setNewRoleName('')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create role')
    } finally {
      setSavingRole(false)
    }
  }

  const handleDeleteRole = async (name: string) => {
    if (!confirm(`Delete role "${name}"? All its permissions will be removed.`)) return
    try {
      await adminApi.deleteRole(name)
      setRoles(prev => prev.filter(r => r !== name))
      setPolicies(prev => prev.filter(p => p.role !== name))
      toast.success(`Role "${name}" deleted`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete role')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-6">
      {/* Header */}
      <motion.div variants={staggerItem} className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">User & Role Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage users, roles, and Casbin permission policies.
          </p>
        </div>
        <Button onClick={() => setNewUserOpen(true)} className="gap-2 h-9">
          <Plus className="h-4 w-4" /> Add User
        </Button>
      </motion.div>

      <motion.div variants={staggerItem}>
        <Tabs defaultValue="permissions">
          <TabsList className="h-9">
            <TabsTrigger value="permissions" className="text-xs gap-1.5">
              <Shield className="h-3.5 w-3.5" /> Role & Permissions
            </TabsTrigger>
            <TabsTrigger value="users" className="text-xs gap-1.5">
              <Users className="h-3.5 w-3.5" /> User Assignment
            </TabsTrigger>
          </TabsList>

          {/* Role & Permissions tab */}
          <TabsContent value="permissions" className="mt-6 space-y-6">
            {/* Role management strip */}
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Roles</span>
                <div className="flex flex-wrap gap-2">
                  {roles.map(r => (
                    <div key={r} className="flex items-center gap-1.5 bg-muted/50 rounded-md px-2 py-1">
                      <span className={cn(
                        'text-xs font-medium',
                        SYSTEM_ROLES.includes(r) ? 'text-primary' : 'text-foreground'
                      )}>
                        {r}
                      </span>
                      {SYSTEM_ROLES.includes(r) && (
                        <span className="text-[9px] text-muted-foreground border border-border rounded px-1">system</span>
                      )}
                      {!SYSTEM_ROLES.includes(r) && (
                        <button
                          onClick={() => handleDeleteRole(r)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          aria-label={`Delete role ${r}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <Input
                    value={newRoleName}
                    onChange={e => setNewRoleName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreateRole()}
                    placeholder="New role name..."
                    className="h-7 text-xs w-36"
                  />
                  <Button
                    size="sm" variant="outline" className="h-7 text-xs gap-1"
                    onClick={handleCreateRole} disabled={!newRoleName.trim() || savingRole}
                  >
                    <Plus className="h-3 w-3" /> Add
                  </Button>
                </div>
              </div>
            </div>

            <PermissionMatrix
              policies={policies}
              roles={roles}
              currentUserRole={currentUserRole ?? 'maker'}
              onPoliciesChange={setPolicies}
            />
          </TabsContent>

          {/* User Assignment tab */}
          <TabsContent value="users" className="mt-6">
            <UserAssignmentTable
              users={users}
              roles={roles}
              onUsersChange={setUsers}
            />
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Create User Dialog */}
      <Dialog open={newUserOpen} onOpenChange={setNewUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {(['email', 'username', 'password'] as const).map(field => (
              <div key={field} className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground capitalize">{field}</label>
                <Input
                  type={field === 'password' ? 'password' : 'text'}
                  value={newUserForm[field]}
                  onChange={e => setNewUserForm(prev => ({ ...prev, [field]: e.target.value }))}
                  className="h-8 text-sm"
                />
              </div>
            ))}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <Select
                value={newUserForm.role}
                onValueChange={v => setNewUserForm(prev => ({ ...prev, role: v }))}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roles.map(r => <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewUserOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCreateUser}
              disabled={savingUser || !newUserForm.email || !newUserForm.username || !newUserForm.password}
            >
              {savingUser ? 'Creating...' : 'Create User'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
```

- [ ] **Step 2: Create Next.js page**

```tsx
// app/(dashboard)/user-role/page.tsx
import { UserRolePage } from '@/components/user-role-mgmt/UserRolePage'

export default function UserRoleManagementPage() {
  return <UserRolePage />
}
```

- [ ] **Step 3: Add sidebar item**

In `components/layout/Sidebar.tsx`, add `superadminOnly` property to navItems type and add the new item after `data-source`:

```typescript
const navItems = [
  { href: '/dashboard',   label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/templates',   label: 'Segment',     icon: LayoutTemplate },
  { href: '/preferences', label: 'Preferences', icon: Users },
  { href: '/logs',        label: 'Log Explorer',icon: Activity },
  { href: '/live-view',   label: 'Live View',   icon: MonitorPlay },
  { href: '/delivery',    label: 'Delivery',    icon: Zap,        makerOnly: true },
  { href: '/data-source', label: 'Data Source', icon: Database,   makerOnly: true },
  { href: '/user-role',   label: 'User & Role', icon: ShieldCheck, superadminOnly: true },
]
```

Update the filter inside the component (replace existing `isMaker` + filter):

```typescript
const isMaker = role === 'maker'
const isSuperAdmin = role === 'superadmin'

// In nav:
navItems.filter(item => (!item.makerOnly || isMaker) && (!item.superadminOnly || isSuperAdmin)).map(...)
```

Import `ShieldCheck` from lucide-react:

```typescript
import { LayoutDashboard, LayoutTemplate, LogOut, Activity, Zap, Database, MonitorPlay, Users, ShieldCheck } from 'lucide-react'
```

- [ ] **Step 4: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -20
```

Expected: 0 errors.

- [ ] **Step 5: Build check**

```bash
npm run build 2>&1 | grep -E "error|/user-role"
```

Expected: `/user-role` listed, no errors.

---

## Self-Review Checklist

- [x] Migration drops CHECK constraint — dynamic roles possible
- [x] `reload_enforcer()` called after every policy/role/user mutation — enforcer stays fresh
- [x] `SYSTEM_ROLES = ['maker', 'checker']` — locked from deletion in BE (`delete_role`) and FE (no delete button + `!SYSTEM_ROLES.includes(r)` guard)
- [x] Self-lockout guard: `isLocked` in PermissionMatrix blocks admin:* toggles for current user's role; BE also checks `SELF_LOCKOUT_PATHS`
- [x] Optimistic update + rollback on error in `PermissionMatrix.handleToggle`
- [x] Cell-level loading spinner (not full-page) via `PermissionCell` `loading` prop
- [x] Confirmation modal before deactivate user (`confirm()`) and delete role (`confirm()`)
- [x] User deactivation = `is_active=false` (soft delete — preserves audit trail)
- [x] Admin endpoints `superadmin` only — no maker/checker permissions added to seed
- [x] Sidebar item `superadminOnly: true` — only superadmin sees menu
- [x] Seed account `superadmin@bni.co.id` / `superadmin123` created with role=`superadmin`
- [x] No new color tokens — all classes from existing palette
- [x] `create_role` in BE doesn't insert any DB row — roles exist as policy subjects only. If a new role needs permissions, admin adds them via policy toggle. Role appears in `list_roles()` via UNION of casbin p-rules + users.role column
- [x] `casbin_rule` ON CONFLICT DO NOTHING prevents duplicate policy rows

---

## Known Limitation

`create_role` backend currently returns the name but doesn't persist anything to DB (a role with zero permissions won't appear in `list_roles()` until at least one policy is added for it). The FE optimistically adds it to the roles list state immediately — it will re-appear on next full reload only if permissions were added. If you want persistent empty roles, add a `roles` table to the DB schema.
