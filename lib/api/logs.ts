import { getAuthToken } from '@/lib/auth'
import { Channel, LogStatus, LogsPage, PeriodFilter, PERIOD_TO_MS } from '@/lib/store/log-types'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function periodToDateRange(period: PeriodFilter): { from_date: string; to_date: string } {
  const now = new Date()
  const from = new Date(now.getTime() - PERIOD_TO_MS[period])
  return { from_date: from.toISOString(), to_date: now.toISOString() }
}

export interface FetchLogsParams {
  channel?: Channel
  status?: LogStatus | 'all'
  search?: string
  recipient?: string
  period: PeriodFilter
  page: number
  page_size?: number
}

export async function fetchLogs(params: FetchLogsParams): Promise<LogsPage> {
  const token = getAuthToken()
  const qs = new URLSearchParams()

  if (params.channel) qs.set('channel', params.channel)
  if (params.status && params.status !== 'all') qs.set('status', params.status)
  if (params.search) qs.set('search', params.search)
  if (params.recipient) qs.set('search', params.recipient)
  qs.set('page', String(params.page))
  qs.set('page_size', String(params.page_size ?? 50))

  const { from_date, to_date } = periodToDateRange(params.period)
  qs.set('from_date', from_date)
  qs.set('to_date', to_date)

  const res = await fetch(`${API_BASE}/api/v1/logs?${qs.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) throw new Error(`Logs API error: ${res.status}`)
  return res.json() as Promise<LogsPage>
}
