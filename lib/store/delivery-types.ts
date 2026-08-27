export type DeliveryChannel = 'whatsapp' | 'sms' | 'email'
export type QueueBehavior = 'delay' | 'reject'
export type FinalAction = 'mark-failed' | 'discard' | 'dead-letter'

export interface ChannelCapability {
  key: string
  label: string
  description: string
  enabled: boolean
}

export interface ChannelConfig {
  channel: DeliveryChannel
  enabled: boolean
  capabilities: ChannelCapability[]
}

export interface RateLimitConfig {
  channel: DeliveryChannel
  enabled: boolean
  limit: number
  queueBehavior: QueueBehavior
  throttle_ms: number
}

export interface RetryConfig {
  channel: DeliveryChannel
  enabled: boolean
  maxAttempts: number
  initialDelay: number
  finalAction: FinalAction
}

export interface ChannelAccount {
  id: string
  channel: DeliveryChannel
  name: string
  isDefault: boolean
  enabled: boolean
  config: Record<string, string>
}
