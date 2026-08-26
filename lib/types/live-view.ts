export type LiveChannel = 'email' | 'wa' | 'sms'
export type LiveStatus = 'sent' | 'failed'
export type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

export interface LiveEvent {
  id: string
  channel: LiveChannel
  to: string
  message: string
  subject?: string
  from_name?: string
  timestamp?: string
  status: LiveStatus
}

export interface WsMessage {
  type: 'notification' | 'connected' | 'pong'
  data?: LiveEvent
  message?: string
}
