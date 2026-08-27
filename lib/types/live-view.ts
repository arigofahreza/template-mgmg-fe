export type LiveChannel = 'email' | 'wa' | 'sms'
export type LiveStatus = 'sent' | 'failed'
export type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

export interface LiveEvent {
  id: string
  channel: LiveChannel
  event_id?: string
  template_id?: string
  sender?: string
  receiver?: string
  // backward-compat aliases (WA/SMS feeds use these)
  to: string
  from_name?: string
  subject?: string
  body?: string
  message: string          // short preview / WA+SMS content
  timestamp?: string
  status: LiveStatus
  payload?: Record<string, unknown>
}

export interface WsMessage {
  type: 'notification' | 'connected' | 'pong'
  data?: LiveEvent
  message?: string
}
