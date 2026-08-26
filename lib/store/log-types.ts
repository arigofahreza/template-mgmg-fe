export type Channel = 'sms' | 'whatsapp' | 'email'

export type LogStatus = 'PENDING' | 'SENT' | 'FAILED' | 'DELIVERED'

export interface CommunicationLog {
  id: string
  event_id: string
  template_id: string | null
  channel: Channel
  recipient: string
  subject: string | null
  status: LogStatus
  error_message: string | null
  payload: Record<string, unknown> | null
  sent_at: string | null
  created_at: string
  updated_at: string
  retry_count: number
}

export type PeriodFilter = 'last-15m' | 'last-1h' | 'last-6h' | 'last-24h' | 'last-7d'

export interface LogFilters {
  search: string
  period: PeriodFilter
  status: LogStatus | 'all'
  recipient: string
}

export interface LogsPage {
  data: CommunicationLog[]
  total: number
  page: number
  page_size: number
}

export interface TimelinePoint {
  label: string
  fullLabel: string
  count: number
}

export const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: 'last-15m', label: 'Last 15 minutes' },
  { value: 'last-1h', label: 'Last hour' },
  { value: 'last-6h', label: 'Last 6 hours' },
  { value: 'last-24h', label: 'Last 24 hours' },
  { value: 'last-7d', label: 'Last 7 days' },
]

export const STATUS_OPTIONS: { value: LogStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'SENT', label: 'Sent' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'FAILED', label: 'Failed' },
]

export const PERIOD_TO_MS: Record<PeriodFilter, number> = {
  'last-15m': 15 * 60 * 1000,
  'last-1h': 60 * 60 * 1000,
  'last-6h': 6 * 60 * 60 * 1000,
  'last-24h': 24 * 60 * 60 * 1000,
  'last-7d': 7 * 24 * 60 * 60 * 1000,
}
