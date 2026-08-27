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
