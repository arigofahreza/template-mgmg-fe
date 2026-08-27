# Preferences Feature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Preferences" menu for managing `nasabah_preferences` (customer channel/segment preferences), add `segment_id` FK column to that table, rename "Templates" sidebar label → "Segment", and wire a full CRUD FE page consuming the new BE API.

**Architecture:** New FastAPI router + service for `nasabah_preferences`; new Next.js page `/preferences` with data table + dialog form; sidebar rename + new nav entry. DB migration adds `segment_id uuid NULL REFERENCES bni_notification_templates(id)` to `nasabah_preferences`.

**Tech Stack:** FastAPI + psycopg2 (RealDictCursor), Pydantic v2, Next.js 14 App Router, shadcn/ui (Dialog, Select, Switch, Table), lucide-react, TypeScript strict.

**Spec:** User DDL + sidebar conventions from `components/layout/Sidebar.tsx`.

## Global Constraints

- Python 3.10+; `dict | None` union syntax allowed
- FastAPI + psycopg2 (raw SQL, no ORM); always use `RealDictCursor` via `get_db_connection()` from `database.py`
- Pydantic v2 (`from pydantic import BaseModel`)
- Next.js 14 App Router; `'use client'` only on components using hooks/browser APIs
- TypeScript strict mode; no `any`
- shadcn/ui + lucide-react only; no new npm packages
- `getAuthToken()` from `@/lib/auth` for JWT
- API base URL: `process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'`
- All API calls: `Authorization: Bearer <token>` header
- Casbin permission guard: `require_permission('/api/v1/preferences', 'GET|POST|PUT|DELETE')`
- Maker: full CRUD; Checker: read-only (no Create/Edit/Delete buttons in UI)
- `kanal_preferensi` values: `'email' | 'sms' | 'whatsapp'`
- `status_langganan`: `1` = active, `0` = inactive
- DB table name: `nasabah_preferences`
- FK table: `bni_notification_templates` (PK: `id` uuid)
- Migration SQL must be idempotent (`ADD COLUMN IF NOT EXISTS`)

---

### Task 1: DB Migration — Add `segment_id` FK column

**Files:**
- Create: `template-service-api/migrations/add_segment_id_to_nasabah_preferences.sql`

**Interfaces:**
- Consumes: nothing
- Produces: `segment_id uuid NULL REFERENCES bni_notification_templates(id) ON DELETE SET NULL` column on `nasabah_preferences`

- [ ] **Step 1: Create migration SQL file**

```sql
-- Migration: add segment_id FK to nasabah_preferences
ALTER TABLE public.nasabah_preferences
    ADD COLUMN IF NOT EXISTS segment_id uuid NULL;

-- Add FK only if it doesn't already exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'nasabah_preferences_segment_id_fkey'
          AND table_name = 'nasabah_preferences'
    ) THEN
        ALTER TABLE public.nasabah_preferences
            ADD CONSTRAINT nasabah_preferences_segment_id_fkey
            FOREIGN KEY (segment_id) REFERENCES public.bni_notification_templates(id) ON DELETE SET NULL;
    END IF;
END $$;
```

- [ ] **Step 2: Run migration against dev DB**

```bash
# From template-service-api/
psql "postgresql://pln_user:pln_pass_12#\$@10.10.8.60:5432/pln_db" \
  -f migrations/add_segment_id_to_nasabah_preferences.sql
```

Expected: no error, `ALTER TABLE` succeeds.

- [ ] **Step 3: Commit**

```bash
git add migrations/add_segment_id_to_nasabah_preferences.sql
git commit -m "feat: add segment_id FK column to nasabah_preferences"
```

---

### Task 2: BE — Pydantic models + service + router for Preferences

**Files:**
- Create: `template-service-api/models/preference.py`
- Create: `template-service-api/services/preferences_service.py`
- Create: `template-service-api/routers/preferences.py`
- Modify: `template-service-api/main.py`

**Interfaces:**
- Consumes: `get_db_connection()` from `database`, `require_permission` from `casbin_enforcer`
- Produces:
  - `GET /api/v1/preferences` → `PreferencesPage` (paginated list)
  - `POST /api/v1/preferences` → `PreferenceResponse`
  - `GET /api/v1/preferences/{cif}` → `PreferenceResponse`
  - `PUT /api/v1/preferences/{cif}` → `PreferenceResponse`
  - `DELETE /api/v1/preferences/{cif}` → `{"message": "Deleted"}`

- [ ] **Step 1: Create `models/preference.py`**

```python
from pydantic import BaseModel
from typing import Optional
from uuid import UUID

class PreferenceBase(BaseModel):
    acct_no: str
    no_hp: str
    email: str
    kanal_preferensi: str          # 'email' | 'sms' | 'whatsapp'
    status_langganan: int           # 1=active, 0=inactive
    kode_segmen: Optional[str] = None
    segment_id: Optional[UUID] = None

class PreferenceCreate(PreferenceBase):
    cif: str

class PreferenceUpdate(PreferenceBase):
    pass

class PreferenceResponse(PreferenceBase):
    cif: str

    class Config:
        from_attributes = True
```

- [ ] **Step 2: Create `services/preferences_service.py`**

```python
from database import get_db_connection
from models.preference import PreferenceCreate, PreferenceUpdate

class PreferencesService:
    @staticmethod
    def get_all(
        search: str | None = None,
        kanal: str | None = None,
        status: int | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> dict:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            conditions: list[str] = []
            params: list = []

            if search:
                conditions.append("(cif ILIKE %s OR email ILIKE %s OR no_hp ILIKE %s)")
                params.extend([f'%{search}%', f'%{search}%', f'%{search}%'])
            if kanal:
                conditions.append("kanal_preferensi = %s")
                params.append(kanal)
            if status is not None:
                conditions.append("status_langganan = %s")
                params.append(status)

            where = f"WHERE {' AND '.join(conditions)}" if conditions else ""

            cursor.execute(f"SELECT COUNT(*) FROM nasabah_preferences {where}", params)
            total = int(cursor.fetchone()['count'])

            offset = (page - 1) * page_size
            cursor.execute(f"""
                SELECT np.cif, np.acct_no, np.no_hp, np.email,
                       np.kanal_preferensi, np.status_langganan,
                       np.kode_segmen, np.segment_id,
                       bt.nama_template as segment_name
                FROM nasabah_preferences np
                LEFT JOIN bni_notification_templates bt ON bt.id = np.segment_id
                {where}
                ORDER BY np.cif
                LIMIT %s OFFSET %s
            """, params + [page_size, offset])

            rows = cursor.fetchall()
            data = []
            for row in rows:
                d = dict(row)
                if d.get('segment_id') is not None:
                    d['segment_id'] = str(d['segment_id'])
                data.append(d)

            return {'data': data, 'total': total, 'page': page, 'page_size': page_size}
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def get_by_cif(cif: str) -> dict | None:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT np.*, bt.nama_template as segment_name
                FROM nasabah_preferences np
                LEFT JOIN bni_notification_templates bt ON bt.id = np.segment_id
                WHERE np.cif = %s
            """, (cif,))
            row = cursor.fetchone()
            if not row:
                return None
            d = dict(row)
            if d.get('segment_id') is not None:
                d['segment_id'] = str(d['segment_id'])
            return d
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def create(data: PreferenceCreate) -> dict:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                INSERT INTO nasabah_preferences
                    (cif, acct_no, no_hp, email, kanal_preferensi, status_langganan, kode_segmen, segment_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING *
            """, (
                data.cif, data.acct_no, data.no_hp, data.email,
                data.kanal_preferensi, data.status_langganan,
                data.kode_segmen, str(data.segment_id) if data.segment_id else None,
            ))
            row = cursor.fetchone()
            conn.commit()
            d = dict(row)
            if d.get('segment_id') is not None:
                d['segment_id'] = str(d['segment_id'])
            return d
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def update(cif: str, data: PreferenceUpdate) -> dict | None:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                UPDATE nasabah_preferences SET
                    acct_no = %s, no_hp = %s, email = %s,
                    kanal_preferensi = %s, status_langganan = %s,
                    kode_segmen = %s, segment_id = %s
                WHERE cif = %s
                RETURNING *
            """, (
                data.acct_no, data.no_hp, data.email,
                data.kanal_preferensi, data.status_langganan,
                data.kode_segmen, str(data.segment_id) if data.segment_id else None,
                cif,
            ))
            row = cursor.fetchone()
            conn.commit()
            if not row:
                return None
            d = dict(row)
            if d.get('segment_id') is not None:
                d['segment_id'] = str(d['segment_id'])
            return d
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def delete(cif: str) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("DELETE FROM nasabah_preferences WHERE cif = %s", (cif,))
            deleted = cursor.rowcount > 0
            conn.commit()
            return deleted
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    @staticmethod
    def get_segments() -> list[dict]:
        """List bni_notification_templates for segment_id dropdown."""
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT id, nama_template, kanal, kode_segmen
                FROM bni_notification_templates
                WHERE is_active = true
                ORDER BY nama_template
            """)
            rows = cursor.fetchall()
            return [
                {**dict(r), 'id': str(r['id'])}
                for r in rows
            ]
        finally:
            cursor.close()
            conn.close()
```

- [ ] **Step 3: Create `routers/preferences.py`**

```python
from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from models.preference import PreferenceCreate, PreferenceUpdate
from services.preferences_service import PreferencesService
from casbin_enforcer import require_permission

router = APIRouter()

@router.get("/preferences")
def list_preferences(
    search: Optional[str] = Query(default=None),
    kanal: Optional[str] = Query(default=None),
    status: Optional[int] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _user=Depends(require_permission('/api/v1/preferences', 'GET'))
):
    try:
        return PreferencesService.get_all(search=search, kanal=kanal, status=status, page=page, page_size=page_size)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/preferences/segments")
def list_segments(
    _user=Depends(require_permission('/api/v1/preferences', 'GET'))
):
    try:
        return PreferencesService.get_segments()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/preferences", status_code=201)
def create_preference(
    data: PreferenceCreate,
    _user=Depends(require_permission('/api/v1/preferences', 'POST'))
):
    try:
        return PreferencesService.create(data)
    except Exception as e:
        if 'duplicate key' in str(e).lower():
            raise HTTPException(status_code=409, detail=f"CIF {data.cif} already exists")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/preferences/{cif}")
def get_preference(
    cif: str,
    _user=Depends(require_permission('/api/v1/preferences', 'GET'))
):
    row = PreferencesService.get_by_cif(cif)
    if not row:
        raise HTTPException(status_code=404, detail="Preference not found")
    return row

@router.put("/preferences/{cif}")
def update_preference(
    cif: str,
    data: PreferenceUpdate,
    _user=Depends(require_permission('/api/v1/preferences', 'PUT'))
):
    try:
        row = PreferencesService.update(cif, data)
        if not row:
            raise HTTPException(status_code=404, detail="Preference not found")
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/preferences/{cif}")
def delete_preference(
    cif: str,
    _user=Depends(require_permission('/api/v1/preferences', 'DELETE'))
):
    try:
        deleted = PreferencesService.delete(cif)
        if not deleted:
            raise HTTPException(status_code=404, detail="Preference not found")
        return {"message": "Deleted successfully", "cif": cif}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

- [ ] **Step 4: Register router in `main.py`**

Add to imports:
```python
from routers import templates, dashboard, logs, auth as auth_router, live_view as live_view_router, preferences as preferences_router
```

Add after live_view include:
```python
app.include_router(preferences_router.router, prefix="/api/v1", tags=["Preferences"])
```

- [ ] **Step 5: Verify server starts**

```bash
cd template-service-api
uvicorn main:app --reload --port 8123
```

Expected: no import errors, `GET /api/v1/preferences` returns `{data:[], total:0, page:1, page_size:50}`.

- [ ] **Step 6: Commit**

```bash
git add models/preference.py services/preferences_service.py routers/preferences.py main.py
git commit -m "feat: preferences API — CRUD for nasabah_preferences with segment FK"
```

---

### Task 3: FE — Types + API client

**Files:**
- Create: `template-mgmg-fe/lib/types/preferences.ts`
- Create: `template-mgmg-fe/lib/api/preferences.ts`

**Interfaces:**
- Consumes: `getAuthToken()` from `@/lib/auth`
- Produces:
  - `Preference`, `SegmentOption`, `PreferencesPage` types
  - `fetchPreferences(params)`, `fetchSegments()`, `createPreference()`, `updatePreference()`, `deletePreference()`

- [ ] **Step 1: Create `lib/types/preferences.ts`**

```typescript
export type KanalPreferensi = 'email' | 'sms' | 'whatsapp'

export interface Preference {
  cif: string
  acct_no: string
  no_hp: string
  email: string
  kanal_preferensi: KanalPreferensi
  status_langganan: 0 | 1
  kode_segmen: string | null
  segment_id: string | null
  segment_name?: string | null
}

export interface SegmentOption {
  id: string
  nama_template: string
  kanal: string
  kode_segmen: string | null
}

export interface PreferencesPage {
  data: Preference[]
  total: number
  page: number
  page_size: number
}

export interface PreferenceFormData {
  cif: string
  acct_no: string
  no_hp: string
  email: string
  kanal_preferensi: KanalPreferensi
  status_langganan: 0 | 1
  kode_segmen: string
  segment_id: string
}
```

- [ ] **Step 2: Create `lib/api/preferences.ts`**

```typescript
import { getAuthToken } from '@/lib/auth'
import { Preference, PreferencesPage, SegmentOption, PreferenceFormData } from '@/lib/types/preferences'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function headers(): Record<string, string> {
  const token = getAuthToken()
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
}

export interface FetchPreferencesParams {
  search?: string
  kanal?: string
  status?: number
  page: number
  page_size?: number
}

export async function fetchPreferences(params: FetchPreferencesParams): Promise<PreferencesPage> {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.kanal) qs.set('kanal', params.kanal)
  if (params.status !== undefined) qs.set('status', String(params.status))
  qs.set('page', String(params.page))
  qs.set('page_size', String(params.page_size ?? 50))
  const res = await fetch(`${API_BASE}/api/v1/preferences?${qs}`, { headers: headers() })
  if (!res.ok) throw new Error(`Preferences API error: ${res.status}`)
  return res.json()
}

export async function fetchSegments(): Promise<SegmentOption[]> {
  const res = await fetch(`${API_BASE}/api/v1/preferences/segments`, { headers: headers() })
  if (!res.ok) throw new Error(`Segments API error: ${res.status}`)
  return res.json()
}

export async function createPreference(data: PreferenceFormData): Promise<Preference> {
  const res = await fetch(`${API_BASE}/api/v1/preferences`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      ...data,
      status_langganan: Number(data.status_langganan),
      segment_id: data.segment_id || null,
      kode_segmen: data.kode_segmen || null,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail ?? `Create failed: ${res.status}`)
  }
  return res.json()
}

export async function updatePreference(cif: string, data: Omit<PreferenceFormData, 'cif'>): Promise<Preference> {
  const res = await fetch(`${API_BASE}/api/v1/preferences/${encodeURIComponent(cif)}`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify({
      ...data,
      status_langganan: Number(data.status_langganan),
      segment_id: data.segment_id || null,
      kode_segmen: data.kode_segmen || null,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail ?? `Update failed: ${res.status}`)
  }
  return res.json()
}

export async function deletePreference(cif: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/preferences/${encodeURIComponent(cif)}`, {
    method: 'DELETE',
    headers: headers(),
  })
  if (!res.ok) throw new Error(`Delete failed: ${res.status}`)
}
```

- [ ] **Step 3: TypeScript check**

```bash
cd template-mgmg-fe && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add lib/types/preferences.ts lib/api/preferences.ts
git commit -m "feat: preferences types and API client"
```

---

### Task 4: FE — PreferenceFormDialog component

**Files:**
- Create: `template-mgmg-fe/components/preferences/PreferenceFormDialog.tsx`

**Interfaces:**
- Consumes: `Preference`, `SegmentOption`, `PreferenceFormData` from `@/lib/types/preferences`; `createPreference`, `updatePreference` from `@/lib/api/preferences`; shadcn Dialog, Input, Label, Select, Button
- Produces: `export function PreferenceFormDialog({ open, onClose, onSuccess, editTarget, segments }: PreferenceFormDialogProps): JSX.Element`

- [ ] **Step 1: Create `components/preferences/PreferenceFormDialog.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { Preference, SegmentOption, PreferenceFormData, KanalPreferensi } from '@/lib/types/preferences'
import { createPreference, updatePreference } from '@/lib/api/preferences'

interface PreferenceFormDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  editTarget: Preference | null
  segments: SegmentOption[]
}

const EMPTY: PreferenceFormData = {
  cif: '', acct_no: '', no_hp: '', email: '',
  kanal_preferensi: 'email', status_langganan: 1,
  kode_segmen: '', segment_id: '',
}

export function PreferenceFormDialog({ open, onClose, onSuccess, editTarget, segments }: PreferenceFormDialogProps) {
  const [form, setForm] = useState<PreferenceFormData>(EMPTY)
  const [saving, setSaving] = useState(false)
  const isEdit = !!editTarget

  useEffect(() => {
    if (editTarget) {
      setForm({
        cif: editTarget.cif,
        acct_no: editTarget.acct_no,
        no_hp: editTarget.no_hp,
        email: editTarget.email,
        kanal_preferensi: editTarget.kanal_preferensi,
        status_langganan: editTarget.status_langganan,
        kode_segmen: editTarget.kode_segmen ?? '',
        segment_id: editTarget.segment_id ?? '',
      })
    } else {
      setForm(EMPTY)
    }
  }, [editTarget, open])

  const set = (k: keyof PreferenceFormData, v: string | number) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.cif || !form.acct_no || !form.no_hp || !form.email) {
      toast.error('CIF, account number, phone, and email are required')
      return
    }
    setSaving(true)
    try {
      if (isEdit) {
        const { cif, ...rest } = form
        void cif
        await updatePreference(editTarget!.cif, rest)
        toast.success('Preference updated')
      } else {
        await createPreference(form)
        toast.success('Preference created')
      }
      onSuccess()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Preference' : 'Add Preference'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cif" className="text-xs">CIF *</Label>
              <Input
                id="cif"
                value={form.cif}
                onChange={(e) => set('cif', e.target.value)}
                placeholder="e.g. 1234567890"
                className="h-8 text-sm"
                disabled={isEdit}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acct_no" className="text-xs">Account No *</Label>
              <Input
                id="acct_no"
                value={form.acct_no}
                onChange={(e) => set('acct_no', e.target.value)}
                placeholder="e.g. 0011223344"
                className="h-8 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="no_hp" className="text-xs">Phone *</Label>
              <Input
                id="no_hp"
                value={form.no_hp}
                onChange={(e) => set('no_hp', e.target.value)}
                placeholder="+628..."
                className="h-8 text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs">Email *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="user@example.com"
                className="h-8 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Channel *</Label>
              <Select value={form.kanal_preferensi} onValueChange={(v) => set('kanal_preferensi', v as KanalPreferensi)}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Segment</Label>
              <Select
                value={form.segment_id || '__none__'}
                onValueChange={(v) => {
                  const seg = segments.find(s => s.id === v)
                  set('segment_id', v === '__none__' ? '' : v)
                  set('kode_segmen', seg?.kode_segmen ?? '')
                }}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {segments.map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nama_template}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="status"
              checked={form.status_langganan === 1}
              onCheckedChange={(v) => set('status_langganan', v ? 1 : 0)}
            />
            <Label htmlFor="status" className="text-sm cursor-pointer">
              Active subscription
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
cd template-mgmg-fe && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add components/preferences/PreferenceFormDialog.tsx
git commit -m "feat: PreferenceFormDialog — create/edit form with segment dropdown"
```

---

### Task 5: FE — PreferencesPage + route + sidebar

**Files:**
- Create: `template-mgmg-fe/components/preferences/PreferencesPage.tsx`
- Create: `template-mgmg-fe/app/(dashboard)/preferences/page.tsx`
- Modify: `template-mgmg-fe/components/layout/Sidebar.tsx`

**Interfaces:**
- Consumes: `PreferenceFormDialog`, all types + API functions from Tasks 3-4
- Produces: `/preferences` route accessible from sidebar

- [ ] **Step 1: Create `components/preferences/PreferencesPage.tsx`**

```tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Trash2, Pencil, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { Preference, PreferencesPage as PreferencesPageType, SegmentOption } from '@/lib/types/preferences'
import { fetchPreferences, fetchSegments, deletePreference } from '@/lib/api/preferences'
import { PreferenceFormDialog } from './PreferenceFormDialog'
import { useRole } from '@/hooks/useRole'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

const KANAL_BADGE: Record<string, string> = {
  email: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  sms: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  whatsapp: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

export function PreferencesPage() {
  const { isMaker } = useRole()
  const [data, setData] = useState<PreferencesPageType>({ data: [], total: 0, page: 1, page_size: PAGE_SIZE })
  const [segments, setSegments] = useState<SegmentOption[]>([])
  const [search, setSearch] = useState('')
  const [kanalFilter, setKanalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Preference | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchPreferences({
        search: search || undefined,
        kanal: kanalFilter || undefined,
        status: statusFilter !== '' ? Number(statusFilter) : undefined,
        page,
        page_size: PAGE_SIZE,
      })
      setData(result)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [search, kanalFilter, statusFilter, page])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    fetchSegments().then(setSegments).catch(() => {})
  }, [])

  const handleDelete = async (cif: string) => {
    if (!confirm(`Delete preference for CIF ${cif}?`)) return
    try {
      await deletePreference(cif)
      toast.success('Preference deleted')
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const handleEdit = (row: Preference) => {
    setEditTarget(row)
    setDialogOpen(true)
  }

  const handleCreate = () => {
    setEditTarget(null)
    setDialogOpen(true)
  }

  const totalPages = Math.ceil(data.total / PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Preferences</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage customer channel and segment preferences.
          </p>
        </div>
        {isMaker && (
          <Button onClick={handleCreate} className="gap-2 h-9">
            <Plus className="h-4 w-4" /> Add Preference
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search CIF, email, phone..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <Select value={kanalFilter || '__all__'} onValueChange={(v) => { setKanalFilter(v === '__all__' ? '' : v); setPage(1) }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder="All channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All channels</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="sms">SMS</SelectItem>
            <SelectItem value="whatsapp">WhatsApp</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter !== '' ? statusFilter : '__all__'} onValueChange={(v) => { setStatusFilter(v === '__all__' ? '' : v); setPage(1) }}>
          <SelectTrigger className="h-8 text-xs w-[120px]">
            <SelectValue placeholder="All status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All status</SelectItem>
            <SelectItem value="1">Active</SelectItem>
            <SelectItem value="0">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">
          {data.total.toLocaleString()} records
        </span>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {['CIF', 'ACCOUNT', 'PHONE', 'EMAIL', 'CHANNEL', 'SEGMENT', 'STATUS', ''].map((h, i) => (
                  <th key={i} className={cn('text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide', i === 0 && 'pl-4', i === 7 && 'pr-4 w-20')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="py-3 px-3"><Skeleton className="h-3 w-full rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : data.data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <Users className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No preferences found</p>
                  </td>
                </tr>
              ) : data.data.map((row) => (
                <tr key={row.cif} className="border-b border-border hover:bg-muted/30 transition-colors">
                  <td className="py-2.5 pl-4 px-3 text-xs font-mono font-medium">{row.cif}</td>
                  <td className="py-2.5 px-3 text-xs font-mono text-muted-foreground">{row.acct_no}</td>
                  <td className="py-2.5 px-3 text-xs font-mono text-muted-foreground">{row.no_hp}</td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground truncate max-w-[160px]">{row.email}</td>
                  <td className="py-2.5 px-3">
                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize', KANAL_BADGE[row.kanal_preferensi] ?? 'bg-muted text-muted-foreground')}>
                      {row.kanal_preferensi}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground">{row.segment_name ?? row.kode_segmen ?? '—'}</td>
                  <td className="py-2.5 px-3">
                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', row.status_langganan === 1 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400')}>
                      {row.status_langganan === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 pr-4">
                    {isMaker && (
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(row.cif)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <PreferenceFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={load}
        editTarget={editTarget}
        segments={segments}
      />
    </div>
  )
}
```

- [ ] **Step 2: Create `app/(dashboard)/preferences/page.tsx`**

```typescript
import { PreferencesPage } from '@/components/preferences/PreferencesPage'

export default function Preferences() {
  return <PreferencesPage />
}
```

- [ ] **Step 3: Update Sidebar — rename Templates → Segment, add Preferences**

In `components/layout/Sidebar.tsx`:

1. Add `Users` to lucide-react import:
```typescript
import { LayoutDashboard, LayoutTemplate, LogOut, Activity, Zap, Database, MonitorPlay, Users } from 'lucide-react'
```

2. Change navItems:
```typescript
const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/templates', label: 'Segment', icon: LayoutTemplate },
  { href: '/preferences', label: 'Preferences', icon: Users },
  { href: '/logs', label: 'Log Explorer', icon: Activity },
  { href: '/live-view', label: 'Live View', icon: MonitorPlay },
  { href: '/delivery', label: 'Delivery', icon: Zap },
  { href: '/data-source', label: 'Data Source', icon: Database },
]
```

- [ ] **Step 4: TypeScript check**

```bash
cd template-mgmg-fe && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add components/preferences/PreferencesPage.tsx \
        app/(dashboard)/preferences/page.tsx \
        components/layout/Sidebar.tsx
git commit -m "feat: Preferences page — CRUD table with segment/channel/status filters; rename Templates menu to Segment"
```

---

## Self-Review

### Spec Coverage

| Requirement | Task |
|------------|------|
| New "Preferences" menu in sidebar | Task 5 (Sidebar) |
| CRUD for `nasabah_preferences` | Tasks 2 (BE) + 4-5 (FE) |
| `segment_id` FK column on `nasabah_preferences` | Task 1 (migration) |
| FK references `bni_notification_templates.id` | Task 1 + Task 2 service JOIN |
| Segment dropdown in form (from `bni_notification_templates`) | Task 4 (PreferenceFormDialog) |
| `kode_segmen` auto-filled from selected segment | Task 4 (onValueChange handler) |
| Channel filter: email/sms/whatsapp | Tasks 2 (query param) + 5 (select) |
| Status filter: active/inactive | Tasks 2 (query param) + 5 (select) |
| Maker: full CRUD, Checker: read-only | Task 5 (`isMaker` guard) |
| Rename "Templates" → "Segment" | Task 5 (Sidebar label) |

### Type Consistency

- `Preference.kanal_preferensi: KanalPreferensi` matches `kanal_preferensi = 'email' | 'sms' | 'whatsapp'` ✓
- `Preference.status_langganan: 0 | 1` matches `int4` in DB ✓
- `SegmentOption.id` passed as `segment_id` in form matches `uuid` FK ✓
- `PreferencesPage` return shape matches `fetchPreferences` return type ✓

### Placeholder Scan — None Found ✓
