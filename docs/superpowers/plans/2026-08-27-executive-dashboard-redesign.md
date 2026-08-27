# Executive Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static template-count dashboard with a live executive dashboard showing real delivery KPIs, trends, channel performance, and template analytics sourced from `notification_logs`.

**Architecture:** Five new BE aggregation endpoints in existing `routers/dashboard.py` (backed by new `services/dashboard_service.py`), consumed by a new FE API layer + five new chart components, rewiring `dashboard/page.tsx` to drop TemplateContext dependency and call real API data.

**Tech Stack:** FastAPI + psycopg2 RealDictCursor (BE), Next.js 16 / React 19 / shadcn chart (recharts wrapper) / framer-motion (FE)

**Spec:** User request — "ubah dashboard, tambahkan/buang chart yang berguna, buat api khusus agregasi, tampilan menarik dengan insight value untuk executive, shadcn chart, motion di setiap widget"

## Global Constraints

- Python raw SQL only — no ORM, psycopg2 RealDictCursor pattern as in existing services
- `notification_logs.status` stored uppercase: SENT, DELIVERED, FAILED, BOUNCED, QUEUED, REJECTED, OPENED, CLICKED, READ
- Delivery success = status IN ('DELIVERED', 'OPENED', 'CLICKED', 'READ')
- All new BE routes go in existing `routers/dashboard.py` — `main.py` already imports it; no changes to `main.py`
- Casbin permissions must be added to `seed.py` for both `maker` and `checker` roles
- `lib/api/*.ts` pattern: `getAuthToken()` + `Authorization: Bearer ${token}` header, `BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'`
- framer-motion already installed; use `staggerContainer` + `staggerItem` from `lib/animations.ts` for widget entrance
- shadcn chart = recharts wrapper; install via `npx shadcn@latest add chart` → creates `components/ui/chart.tsx`
- No `components/ui/chart.tsx` exists yet — must install before FE components
- Keep `RecentTemplatesTable` and its data source (TemplateContext) unchanged
- No TypeScript `any` — type everything
- No comments except where WHY is non-obvious

---

## File Map

**New BE files:**
- `template-service-api/services/dashboard_service.py` — all 5 aggregation queries

**Modified BE files:**
- `template-service-api/routers/dashboard.py` — add 5 new GET routes
- `template-service-api/seed.py` — add Casbin permissions for new routes

**New FE files:**
- `template-mgmg-fe/lib/types/dashboard.ts` — TypeScript types for all 5 API responses
- `template-mgmg-fe/lib/api/dashboard.ts` — fetch functions for all 5 endpoints
- `template-mgmg-fe/components/dashboard/KpiCard.tsx` — animated KPI tile with count-up
- `template-mgmg-fe/components/dashboard/NotificationTrendChart.tsx` — area chart, period toggle (7d/30d/90d)
- `template-mgmg-fe/components/dashboard/ChannelPerformanceChart.tsx` — horizontal grouped bar per channel
- `template-mgmg-fe/components/dashboard/StatusDistributionChart.tsx` — donut chart, status breakdown
- `template-mgmg-fe/components/dashboard/TopTemplatesChart.tsx` — horizontal bar, top 5 templates by volume

**Modified FE files:**
- `template-mgmg-fe/app/(dashboard)/dashboard/page.tsx` — full rewrite using new components
- `template-mgmg-fe/components/ui/chart.tsx` — installed by shadcn CLI (do not hand-write)

---

### Task 1: BE — Dashboard aggregation service

**Files:**
- Create: `template-service-api/services/dashboard_service.py`

**Interfaces:**
- Produces: `DashboardService.get_overview()`, `get_trend(days: int)`, `get_channel_performance()`, `get_top_templates(limit: int)`, `get_status_distribution()`

- [ ] **Step 1: Create `dashboard_service.py`**

```python
from database import get_db_connection


class DashboardService:

    @staticmethod
    def get_overview() -> dict:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT
                        COUNT(*) AS total_sent,
                        COUNT(*) FILTER (WHERE status IN ('DELIVERED','OPENED','CLICKED','READ')) AS total_delivered,
                        COUNT(*) FILTER (WHERE status = 'FAILED') AS total_failed,
                        COUNT(*) FILTER (WHERE status = 'BOUNCED') AS total_bounced,
                        COUNT(*) FILTER (WHERE channel = 'email') AS email_total,
                        COUNT(*) FILTER (WHERE channel = 'whatsapp') AS wa_total,
                        COUNT(*) FILTER (WHERE channel = 'sms') AS sms_total,
                        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') AS last_24h,
                        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours'
                            AND status IN ('DELIVERED','OPENED','CLICKED','READ')) AS last_24h_delivered
                    FROM notification_logs
                """)
                row = cur.fetchone()
                total = row['total_sent'] or 0
                delivered = row['total_delivered'] or 0
                return {
                    "total_sent": total,
                    "total_delivered": delivered,
                    "total_failed": row['total_failed'] or 0,
                    "total_bounced": row['total_bounced'] or 0,
                    "delivery_rate": round(delivered / total * 100, 1) if total > 0 else 0.0,
                    "email_total": row['email_total'] or 0,
                    "wa_total": row['wa_total'] or 0,
                    "sms_total": row['sms_total'] or 0,
                    "last_24h": row['last_24h'] or 0,
                    "last_24h_delivered": row['last_24h_delivered'] or 0,
                }

    @staticmethod
    def get_trend(days: int = 7) -> list[dict]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT
                        DATE(created_at) AS day,
                        COUNT(*) AS total,
                        COUNT(*) FILTER (WHERE status IN ('DELIVERED','OPENED','CLICKED','READ')) AS delivered,
                        COUNT(*) FILTER (WHERE status = 'FAILED') AS failed
                    FROM notification_logs
                    WHERE created_at >= NOW() - INTERVAL '1 day' * %(days)s
                    GROUP BY DATE(created_at)
                    ORDER BY day ASC
                """, {"days": days})
                rows = cur.fetchall()
                return [
                    {
                        "day": str(r["day"]),
                        "total": r["total"],
                        "delivered": r["delivered"],
                        "failed": r["failed"],
                    }
                    for r in rows
                ]

    @staticmethod
    def get_channel_performance() -> list[dict]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT
                        channel,
                        COUNT(*) AS total,
                        COUNT(*) FILTER (WHERE status IN ('DELIVERED','OPENED','CLICKED','READ')) AS delivered,
                        COUNT(*) FILTER (WHERE status = 'FAILED') AS failed,
                        COUNT(*) FILTER (WHERE status = 'BOUNCED') AS bounced
                    FROM notification_logs
                    GROUP BY channel
                    ORDER BY total DESC
                """)
                rows = cur.fetchall()
                return [
                    {
                        "channel": r["channel"],
                        "total": r["total"],
                        "delivered": r["delivered"],
                        "failed": r["failed"],
                        "bounced": r["bounced"],
                        "delivery_rate": round(r["delivered"] / r["total"] * 100, 1) if r["total"] > 0 else 0.0,
                    }
                    for r in rows
                ]

    @staticmethod
    def get_top_templates(limit: int = 5) -> list[dict]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT
                        nl.template_id,
                        COALESCE(t.nama_template, nl.template_id::text) AS nama_template,
                        t.kanal AS channel,
                        COUNT(*) AS total,
                        COUNT(*) FILTER (WHERE nl.status IN ('DELIVERED','OPENED','CLICKED','READ')) AS delivered
                    FROM notification_logs nl
                    LEFT JOIN bni_notification_templates t ON t.id = nl.template_id
                    WHERE nl.template_id IS NOT NULL
                    GROUP BY nl.template_id, t.nama_template, t.kanal
                    ORDER BY total DESC
                    LIMIT %(limit)s
                """, {"limit": limit})
                rows = cur.fetchall()
                return [
                    {
                        "template_id": str(r["template_id"]),
                        "nama_template": r["nama_template"],
                        "channel": r["channel"],
                        "total": r["total"],
                        "delivered": r["delivered"],
                        "delivery_rate": round(r["delivered"] / r["total"] * 100, 1) if r["total"] > 0 else 0.0,
                    }
                    for r in rows
                ]

    @staticmethod
    def get_status_distribution() -> list[dict]:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT status, COUNT(*) AS count
                    FROM notification_logs
                    GROUP BY status
                    ORDER BY count DESC
                """)
                rows = cur.fetchall()
                total = sum(r["count"] for r in rows)
                return [
                    {
                        "status": r["status"],
                        "count": r["count"],
                        "pct": round(r["count"] / total * 100, 1) if total > 0 else 0.0,
                    }
                    for r in rows
                ]
```

- [ ] **Step 2: Verify file saved, no syntax errors**

```bash
cd C:\Users\argfh\Projects\BNI\template-service-api
python -c "from services.dashboard_service import DashboardService; print('OK')"
```

Expected: `OK`

---

### Task 2: BE — New dashboard routes + Casbin permissions

**Files:**
- Modify: `template-service-api/routers/dashboard.py`
- Modify: `template-service-api/seed.py`

**Interfaces:**
- Consumes: `DashboardService.get_overview()`, `get_trend(days)`, `get_channel_performance()`, `get_top_templates(limit)`, `get_status_distribution()`
- Produces:
  - `GET /api/v1/dashboard/overview`
  - `GET /api/v1/dashboard/trend?days=7`
  - `GET /api/v1/dashboard/channel-performance`
  - `GET /api/v1/dashboard/top-templates?limit=5`
  - `GET /api/v1/dashboard/status-distribution`

- [ ] **Step 1: Rewrite `routers/dashboard.py`**

Replace the entire file contents:

```python
from fastapi import APIRouter, HTTPException, Depends, Query
from services.template_service import TemplateService
from services.dashboard_service import DashboardService
from casbin_enforcer import require_permission

router = APIRouter()


@router.get("/dashboard/stats")
def get_stats(
    _user=Depends(require_permission('/api/v1/dashboard/stats', 'GET'))
):
    try:
        stats = TemplateService.get_dashboard_stats()
        return {
            "total": stats['total'],
            "email": stats['email_total'],
            "whatsapp": stats['wa_total'],
            "sms": stats['sms_total']
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/overview")
def get_overview(
    _user=Depends(require_permission('/api/v1/dashboard/overview', 'GET'))
):
    try:
        return DashboardService.get_overview()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/trend")
def get_trend(
    days: int = Query(default=7, ge=1, le=90),
    _user=Depends(require_permission('/api/v1/dashboard/trend', 'GET'))
):
    try:
        return DashboardService.get_trend(days=days)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/channel-performance")
def get_channel_performance(
    _user=Depends(require_permission('/api/v1/dashboard/channel-performance', 'GET'))
):
    try:
        return DashboardService.get_channel_performance()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/top-templates")
def get_top_templates(
    limit: int = Query(default=5, ge=1, le=20),
    _user=Depends(require_permission('/api/v1/dashboard/top-templates', 'GET'))
):
    try:
        return DashboardService.get_top_templates(limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard/status-distribution")
def get_status_distribution(
    _user=Depends(require_permission('/api/v1/dashboard/status-distribution', 'GET'))
):
    try:
        return DashboardService.get_status_distribution()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

- [ ] **Step 2: Add Casbin permissions to `seed.py`**

Append these entries to the `CASBIN_RULES` list (after the existing `/api/v1/dashboard/stats` entries):

```python
    # Dashboard analytics — new aggregation endpoints
    ("p", "maker", "/api/v1/dashboard/overview", "GET"),
    ("p", "maker", "/api/v1/dashboard/trend", "GET"),
    ("p", "maker", "/api/v1/dashboard/channel-performance", "GET"),
    ("p", "maker", "/api/v1/dashboard/top-templates", "GET"),
    ("p", "maker", "/api/v1/dashboard/status-distribution", "GET"),
    ("p", "checker", "/api/v1/dashboard/overview", "GET"),
    ("p", "checker", "/api/v1/dashboard/trend", "GET"),
    ("p", "checker", "/api/v1/dashboard/channel-performance", "GET"),
    ("p", "checker", "/api/v1/dashboard/top-templates", "GET"),
    ("p", "checker", "/api/v1/dashboard/status-distribution", "GET"),
```

- [ ] **Step 3: Verify FastAPI starts without errors**

```bash
cd C:\Users\argfh\Projects\BNI\template-service-api
python -c "from routers.dashboard import router; print('routes:', [r.path for r in router.routes])"
```

Expected output contains all 6 route paths.

---

### Task 3: FE — Install shadcn chart + TypeScript types + API client

**Files:**
- Create (via CLI): `template-mgmg-fe/components/ui/chart.tsx`
- Create: `template-mgmg-fe/lib/types/dashboard.ts`
- Create: `template-mgmg-fe/lib/api/dashboard.ts`

**Interfaces:**
- Produces types: `DashboardOverview`, `TrendPoint`, `ChannelPerf`, `TopTemplate`, `StatusPoint`
- Produces functions: `fetchOverview()`, `fetchTrend(days)`, `fetchChannelPerformance()`, `fetchTopTemplates(limit)`, `fetchStatusDistribution()`

- [ ] **Step 1: Install shadcn chart component**

```bash
cd C:\Users\argfh\Projects\BNI\template-mgmg-fe
npx shadcn@latest add chart
```

Accept all prompts. This creates `components/ui/chart.tsx`.

- [ ] **Step 2: Verify `components/ui/chart.tsx` exists**

```bash
ls components/ui/chart.tsx
```

- [ ] **Step 3: Create `lib/types/dashboard.ts`**

```typescript
export interface DashboardOverview {
  total_sent: number
  total_delivered: number
  total_failed: number
  total_bounced: number
  delivery_rate: number
  email_total: number
  wa_total: number
  sms_total: number
  last_24h: number
  last_24h_delivered: number
}

export interface TrendPoint {
  day: string
  total: number
  delivered: number
  failed: number
}

export interface ChannelPerf {
  channel: string
  total: number
  delivered: number
  failed: number
  bounced: number
  delivery_rate: number
}

export interface TopTemplate {
  template_id: string
  nama_template: string
  channel: string | null
  total: number
  delivered: number
  delivery_rate: number
}

export interface StatusPoint {
  status: string
  count: number
  pct: number
}
```

- [ ] **Step 4: Create `lib/api/dashboard.ts`**

```typescript
import { getAuthToken } from '@/lib/auth'
import type {
  DashboardOverview,
  TrendPoint,
  ChannelPerf,
  TopTemplate,
  StatusPoint,
} from '@/lib/types/dashboard'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

async function get<T>(path: string): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Dashboard API error: ${res.status}`)
  return res.json() as Promise<T>
}

export const dashboardApi = {
  overview: () => get<DashboardOverview>('/api/v1/dashboard/overview'),
  trend: (days: 7 | 30 | 90) => get<TrendPoint[]>(`/api/v1/dashboard/trend?days=${days}`),
  channelPerformance: () => get<ChannelPerf[]>('/api/v1/dashboard/channel-performance'),
  topTemplates: (limit = 5) => get<TopTemplate[]>(`/api/v1/dashboard/top-templates?limit=${limit}`),
  statusDistribution: () => get<StatusPoint[]>('/api/v1/dashboard/status-distribution'),
}
```

- [ ] **Step 5: TypeScript check**

```bash
cd C:\Users\argfh\Projects\BNI\template-mgmg-fe
npx tsc --noEmit --skipLibCheck 2>&1 | head -20
```

Expected: 0 errors in `lib/types/dashboard.ts` and `lib/api/dashboard.ts`.

---

### Task 4: FE — KpiCard component

**Files:**
- Create: `template-mgmg-fe/components/dashboard/KpiCard.tsx`

**Interfaces:**
- Consumes: `staggerItem` from `@/lib/animations`
- Props: `{ label: string; value: number; unit?: string; subLabel?: string; trend?: number; icon: LucideIcon; iconColor?: string; iconBg?: string }`

- [ ] **Step 1: Create `KpiCard.tsx`**

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'

function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0)
  const startRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    startRef.current = null
    const animate = (ts: number) => {
      if (startRef.current === null) startRef.current = ts
      const elapsed = ts - startRef.current
      const progress = Math.min(elapsed / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [target, duration])

  return value
}

interface KpiCardProps {
  label: string
  value: number
  unit?: string
  subLabel?: string
  trend?: number
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
}

export function KpiCard({
  label,
  value,
  unit,
  subLabel,
  trend,
  icon: Icon,
  iconColor = 'text-primary',
  iconBg = 'bg-primary/10 dark:bg-primary/20',
}: KpiCardProps) {
  const displayed = useCountUp(value)
  const positive = trend !== undefined && trend >= 0

  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconBg)}>
          <Icon className={cn('h-5 w-5', iconColor)} />
        </div>
        {trend !== undefined && (
          <span className={cn(
            'flex items-center gap-0.5 text-xs font-medium',
            positive ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
          )}>
            {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums text-foreground">
          {displayed.toLocaleString('id-ID')}{unit}
        </p>
        <p className="text-sm font-medium text-foreground/80 mt-0.5">{label}</p>
        {subLabel && <p className="text-xs text-muted-foreground mt-0.5">{subLabel}</p>}
      </div>
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep KpiCard
```

Expected: no output (zero errors).

---

### Task 5: FE — NotificationTrendChart

**Files:**
- Create: `template-mgmg-fe/components/dashboard/NotificationTrendChart.tsx`

**Interfaces:**
- Consumes: `TrendPoint[]` from `@/lib/types/dashboard`, `ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent` from `@/components/ui/chart`
- Props: `{ data: TrendPoint[]; period: 7 | 30 | 90; onPeriodChange: (p: 7 | 30 | 90) => void }`

- [ ] **Step 1: Create `NotificationTrendChart.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import {
  Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'
import type { TrendPoint } from '@/lib/types/dashboard'

const chartConfig = {
  total: { label: 'Total Sent', color: 'hsl(var(--chart-1))' },
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
  failed: { label: 'Failed', color: 'hsl(var(--chart-5))' },
}

const PERIODS = [7, 30, 90] as const

interface Props {
  data: TrendPoint[]
  period: 7 | 30 | 90
  onPeriodChange: (p: 7 | 30 | 90) => void
}

function formatDay(day: string) {
  const d = new Date(day)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

export function NotificationTrendChart({ data, period, onPeriodChange }: Props) {
  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Notification Trend</h2>
          <p className="text-xs text-muted-foreground">Sent vs delivered vs failed over time</p>
        </div>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              className={cn(
                'text-xs px-3 py-1 rounded-md font-medium transition-colors',
                period === p
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {p}d
            </button>
          ))}
        </div>
      </div>

      <ChartContainer config={chartConfig} className="h-[220px] w-full">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gDelivered" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis
            dataKey="day"
            tickFormatter={formatDay}
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Area
            type="monotone"
            dataKey="total"
            stroke="hsl(var(--chart-1))"
            fill="url(#gTotal)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="delivered"
            stroke="hsl(var(--chart-2))"
            fill="url(#gDelivered)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="failed"
            stroke="hsl(var(--chart-5))"
            fill="none"
            strokeWidth={1.5}
            strokeDasharray="4 2"
          />
        </AreaChart>
      </ChartContainer>
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep NotificationTrendChart
```

Expected: no output.

---

### Task 6: FE — ChannelPerformanceChart

**Files:**
- Create: `template-mgmg-fe/components/dashboard/ChannelPerformanceChart.tsx`

**Interfaces:**
- Consumes: `ChannelPerf[]` from `@/lib/types/dashboard`
- Props: `{ data: ChannelPerf[] }`

- [ ] **Step 1: Create `ChannelPerformanceChart.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import {
  Bar, BarChart, CartesianGrid, XAxis, YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import type { ChannelPerf } from '@/lib/types/dashboard'

const chartConfig = {
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
  failed: { label: 'Failed', color: 'hsl(var(--chart-5))' },
  bounced: { label: 'Bounced', color: 'hsl(var(--chart-4))' },
}

const CHANNEL_LABEL: Record<string, string> = {
  email: 'Email',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
}

interface Props {
  data: ChannelPerf[]
}

export function ChannelPerformanceChart({ data }: Props) {
  const mapped = data.map(d => ({
    ...d,
    channel: CHANNEL_LABEL[d.channel] ?? d.channel,
  }))

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Channel Performance</h2>
        <p className="text-xs text-muted-foreground">Delivered / failed / bounced per channel</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <BarChart
          data={mapped}
          layout="vertical"
          margin={{ top: 0, right: 8, bottom: 0, left: 24 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="channel" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={72} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="delivered" stackId="a" fill="hsl(var(--chart-2))" radius={[0, 0, 0, 0]} />
          <Bar dataKey="failed" stackId="a" fill="hsl(var(--chart-5))" radius={[0, 0, 0, 0]} />
          <Bar dataKey="bounced" stackId="a" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartContainer>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {data.map(d => (
          <div key={d.channel} className="text-center">
            <p className="text-lg font-bold tabular-nums text-foreground">{d.delivery_rate}%</p>
            <p className="text-[10px] text-muted-foreground capitalize">{d.channel} rate</p>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep ChannelPerformanceChart
```

Expected: no output.

---

### Task 7: FE — StatusDistributionChart

**Files:**
- Create: `template-mgmg-fe/components/dashboard/StatusDistributionChart.tsx`

**Interfaces:**
- Consumes: `StatusPoint[]` from `@/lib/types/dashboard`
- Props: `{ data: StatusPoint[] }`

- [ ] **Step 1: Create `StatusDistributionChart.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import { Pie, PieChart, Cell } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import type { StatusPoint } from '@/lib/types/dashboard'

// Map status → chart color var; fallback to chart-3
const STATUS_COLOR: Record<string, string> = {
  DELIVERED: 'hsl(var(--chart-2))',
  SENT: 'hsl(var(--chart-1))',
  OPENED: 'hsl(142 76% 36%)',
  CLICKED: 'hsl(217 91% 60%)',
  READ: 'hsl(199 89% 48%)',
  FAILED: 'hsl(var(--chart-5))',
  BOUNCED: 'hsl(var(--chart-4))',
  REJECTED: 'hsl(0 62% 50%)',
  QUEUED: 'hsl(var(--chart-3))',
}

interface Props {
  data: StatusPoint[]
}

export function StatusDistributionChart({ data }: Props) {
  const chartConfig = Object.fromEntries(
    data.map(d => [
      d.status.toLowerCase(),
      { label: d.status, color: STATUS_COLOR[d.status] ?? 'hsl(var(--chart-3))' },
    ])
  )

  const pieData = data.map(d => ({
    name: d.status.toLowerCase(),
    value: d.count,
    status: d.status,
    pct: d.pct,
  }))

  const total = data.reduce((s, d) => s + d.count, 0)

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Status Distribution</h2>
        <p className="text-xs text-muted-foreground">All-time notification outcomes</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
          >
            {pieData.map(entry => (
              <Cell
                key={entry.status}
                fill={STATUS_COLOR[entry.status] ?? 'hsl(var(--chart-3))'}
              />
            ))}
          </Pie>
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => [`${value} (${pieData.find(d => d.name === name)?.pct ?? 0}%)`, String(name).toUpperCase()]}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent nameKey="name" />} />
        </PieChart>
      </ChartContainer>

      <p className="text-center text-xs text-muted-foreground mt-1">
        {total.toLocaleString('id-ID')} total notifications
      </p>
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep StatusDistributionChart
```

Expected: no output.

---

### Task 8: FE — TopTemplatesChart

**Files:**
- Create: `template-mgmg-fe/components/dashboard/TopTemplatesChart.tsx`

**Interfaces:**
- Consumes: `TopTemplate[]` from `@/lib/types/dashboard`
- Props: `{ data: TopTemplate[] }`

- [ ] **Step 1: Create `TopTemplatesChart.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'
import type { TopTemplate } from '@/lib/types/dashboard'

const CHANNEL_BADGE: Record<string, string> = {
  email: 'bg-primary/10 text-primary',
  whatsapp: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  sms: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
}

const chartConfig = {
  total: { label: 'Total Sent', color: 'hsl(var(--chart-1))' },
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
}

interface Props {
  data: TopTemplate[]
}

export function TopTemplatesChart({ data }: Props) {
  const mapped = data.map(d => ({
    ...d,
    short: d.nama_template.length > 20 ? d.nama_template.slice(0, 18) + '…' : d.nama_template,
  }))

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Top Templates</h2>
        <p className="text-xs text-muted-foreground">Most used by send volume</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <BarChart
          data={mapped}
          layout="vertical"
          margin={{ top: 0, right: 8, bottom: 0, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="short"
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={110}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name, item) => {
                  const tpl = item.payload as TopTemplate & { short: string }
                  return [`${value} (${tpl.delivery_rate}% delivered)`, name === 'total' ? 'Sent' : 'Delivered']
                }}
              />
            }
          />
          <Bar dataKey="total" fill="hsl(var(--chart-1))" radius={[0, 2, 2, 0]} barSize={12} />
          <Bar dataKey="delivered" fill="hsl(var(--chart-2))" radius={[0, 2, 2, 0]} barSize={8} />
        </BarChart>
      </ChartContainer>

      <div className="mt-3 space-y-1.5">
        {data.map((d, i) => (
          <div key={d.template_id} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground w-4 text-right flex-shrink-0">{i + 1}.</span>
              <span className="truncate text-foreground/90 font-medium">{d.nama_template}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {d.channel && (
                <span className={cn('px-1.5 py-0.5 rounded-full text-[10px] font-medium capitalize', CHANNEL_BADGE[d.channel] ?? 'bg-muted text-muted-foreground')}>
                  {d.channel}
                </span>
              )}
              <span className="text-muted-foreground tabular-nums">{d.total.toLocaleString('id-ID')}</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
```

- [ ] **Step 2: TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | grep TopTemplatesChart
```

Expected: no output.

---

### Task 9: FE — Rewrite dashboard page

**Files:**
- Modify: `template-mgmg-fe/app/(dashboard)/dashboard/page.tsx`
- Keep unchanged: `components/dashboard/RecentTemplatesTable.tsx`, `components/dashboard/MetricCard.tsx`

**Interfaces:**
- Consumes: All new components + `dashboardApi` + `DashboardOverview`, `TrendPoint[]`, `ChannelPerf[]`, `TopTemplate[]`, `StatusPoint[]`
- Drops: `useTemplates`, `TemplateDistributionChart` (both removed from imports)

**Layout:**
```
Row 1: 4 KpiCards (total_sent, delivery_rate%, last_24h, total_failed)
Row 2: NotificationTrendChart (full width, with period toggle)
Row 3: ChannelPerformanceChart | StatusDistributionChart (50/50)
Row 4: TopTemplatesChart | RecentTemplatesTable (50/50)
```

- [ ] **Step 1: Rewrite `app/(dashboard)/dashboard/page.tsx`**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Send, BadgePercent, Clock, AlertTriangle,
} from 'lucide-react'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { NotificationTrendChart } from '@/components/dashboard/NotificationTrendChart'
import { ChannelPerformanceChart } from '@/components/dashboard/ChannelPerformanceChart'
import { StatusDistributionChart } from '@/components/dashboard/StatusDistributionChart'
import { TopTemplatesChart } from '@/components/dashboard/TopTemplatesChart'
import { RecentTemplatesTable } from '@/components/dashboard/RecentTemplatesTable'
import { useTemplates } from '@/lib/store/TemplateContext'
import { dashboardApi } from '@/lib/api/dashboard'
import { staggerContainer, staggerItem } from '@/lib/animations'
import type {
  DashboardOverview,
  TrendPoint,
  ChannelPerf,
  TopTemplate,
  StatusPoint,
} from '@/lib/types/dashboard'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Selamat pagi'
  if (h < 17) return 'Selamat siang'
  return 'Selamat malam'
}

const EMPTY_OVERVIEW: DashboardOverview = {
  total_sent: 0, total_delivered: 0, total_failed: 0, total_bounced: 0,
  delivery_rate: 0, email_total: 0, wa_total: 0, sms_total: 0,
  last_24h: 0, last_24h_delivered: 0,
}

export default function DashboardPage() {
  const { allTemplates } = useTemplates()
  const [greeting] = useState(getGreeting)
  const [period, setPeriod] = useState<7 | 30 | 90>(7)

  const [overview, setOverview] = useState<DashboardOverview>(EMPTY_OVERVIEW)
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [channelPerf, setChannelPerf] = useState<ChannelPerf[]>([])
  const [topTemplates, setTopTemplates] = useState<TopTemplate[]>([])
  const [statusDist, setStatusDist] = useState<StatusPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      dashboardApi.overview(),
      dashboardApi.channelPerformance(),
      dashboardApi.topTemplates(5),
      dashboardApi.statusDistribution(),
    ]).then(([ov, cp, tt, sd]) => {
      if (cancelled) return
      setOverview(ov)
      setChannelPerf(cp)
      setTopTemplates(tt)
      setStatusDist(sd)
      setLoading(false)
    }).catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    dashboardApi.trend(period).then(data => {
      if (!cancelled) setTrend(data)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [period])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{greeting}, Admin.</h1>
        <p className="text-muted-foreground mt-1 text-sm">Executive dashboard — notification delivery insights.</p>
      </div>

      {/* KPI row */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <KpiCard
          label="Total Sent"
          value={overview.total_sent}
          icon={Send}
          iconColor="text-primary"
          iconBg="bg-primary/10 dark:bg-primary/20"
          subLabel="All time"
        />
        <KpiCard
          label="Delivery Rate"
          value={overview.delivery_rate}
          unit="%"
          icon={BadgePercent}
          iconColor="text-green-600"
          iconBg="bg-green-50 dark:bg-green-900/20"
          subLabel="Delivered / sent"
        />
        <KpiCard
          label="Last 24 Hours"
          value={overview.last_24h}
          icon={Clock}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-900/20"
          subLabel={`${overview.last_24h_delivered} delivered`}
        />
        <KpiCard
          label="Failed"
          value={overview.total_failed}
          icon={AlertTriangle}
          iconColor="text-red-500"
          iconBg="bg-red-50 dark:bg-red-900/20"
          subLabel={`+${overview.total_bounced} bounced`}
        />
      </motion.div>

      {/* Trend chart full width */}
      <motion.div variants={staggerContainer} initial="initial" animate="enter">
        <NotificationTrendChart data={trend} period={period} onPeriodChange={setPeriod} />
      </motion.div>

      {/* Channel perf + Status donut */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <ChannelPerformanceChart data={channelPerf} />
        <StatusDistributionChart data={statusDist} />
      </motion.div>

      {/* Top templates + Recent templates */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <TopTemplatesChart data={topTemplates} />
        <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-foreground">Recent Templates</h2>
            <p className="text-xs text-muted-foreground">Latest activity across all channels</p>
          </div>
          <RecentTemplatesTable templates={allTemplates.slice(0, 5)} />
        </motion.div>
      </motion.div>
    </div>
  )
}
```

- [ ] **Step 2: Full TypeScript check**

```bash
npx tsc --noEmit --skipLibCheck 2>&1 | head -30
```

Expected: 0 errors.

- [ ] **Step 3: Build check**

```bash
npm run build 2>&1 | tail -20
```

Expected: build succeeds, route `/dashboard` listed in output.

---

## Self-Review Checklist

- [x] Task 1 creates all 5 service methods with correct uppercase status filters
- [x] Task 2 adds all 5 routes + Casbin permissions for both roles
- [x] Task 3 installs shadcn chart before any component imports from it
- [x] Tasks 4-8 each use `staggerItem` motion wrapper — satisfies "motion on every widget"
- [x] Task 9 page drops `TemplateDistributionChart` import (replaced by StatusDistributionChart)
- [x] Task 9 page still uses `useTemplates` for `allTemplates` → RecentTemplatesTable (unchanged)
- [x] `delivery_rate` computed server-side as `round(delivered/total*100, 1)` — no division-by-zero (guarded)
- [x] All FE API calls use `cache: 'no-store'` — live data, not cached
- [x] `useCountUp` cleans up RAF on unmount/target change — no memory leak
- [x] `cancelled` flag in `useEffect` prevents setState after unmount
- [x] No `any` types in any file
- [x] Casbin path strings match exactly: `/api/v1/dashboard/overview`, etc.
