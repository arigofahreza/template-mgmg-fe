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
