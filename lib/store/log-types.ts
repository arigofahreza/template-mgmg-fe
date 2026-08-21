export type Channel = 'sms' | 'whatsapp' | 'email'

export type LogStatus =
  | 'queued'
  | 'processing'
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'opened'
  | 'clicked'
  | 'failed'
  | 'rejected'
  | 'bounced'

export interface CommunicationLog {
  id: string
  channel: Channel
  status: LogStatus
  timestamp: string        // ISO-8601 e.g. "2026-08-21T10:25:21Z"
  recipient: string        // phone number or email
  templateId: string
  templateName: string
  message?: string         // SMS / WA body text
  subject?: string         // Email subject line
  provider: string
  sender?: string          // SMS sender ID
  errorCode?: string
  errorMessage?: string
  sentAt?: string
  deliveredAt?: string
  readAt?: string
  openedAt?: string
  clickedAt?: string
  request?: Record<string, unknown>
  response?: Record<string, unknown>
}

export type PeriodFilter = 'last-15m' | 'last-1h' | 'last-6h' | 'last-24h' | 'last-7d' | 'custom'

export interface LogFilters {
  query: string
  period: PeriodFilter
  status: LogStatus | 'all'
  templateId: string        // 'all' or templateId
  recipient: string
  provider: string
  subject: string           // email-only filter
}

export interface TimelinePoint {
  label: string             // "10:00"
  fullLabel: string         // "10:00 AM"
  count: number
}

export const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: 'last-15m', label: 'Last 15 minutes' },
  { value: 'last-1h', label: 'Last hour' },
  { value: 'last-6h', label: 'Last 6 hours' },
  { value: 'last-24h', label: 'Last 24 hours' },
  { value: 'last-7d', label: 'Last 7 days' },
  { value: 'custom', label: 'Custom range' },
]

export const STATUS_OPTIONS: Record<Channel, { value: LogStatus | 'all'; label: string }[]> = {
  sms: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'failed', label: 'Failed' },
    { value: 'rejected', label: 'Rejected' },
  ],
  whatsapp: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'read', label: 'Read' },
    { value: 'failed', label: 'Failed' },
  ],
  email: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sending', label: 'Sending' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'opened', label: 'Opened' },
    { value: 'clicked', label: 'Clicked' },
    { value: 'failed', label: 'Failed' },
    { value: 'bounced', label: 'Bounced' },
  ],
}
