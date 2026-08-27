export type BrokerStatus = 'connected' | 'connecting' | 'disconnected' | 'error'
export type TopicStatus = 'active' | 'inactive' | 'unavailable'
export type SubscriptionStatus = 'subscribed' | 'not-subscribed' | 'paused'

export interface KafkaBroker {
  id: string
  name: string
  clusterId: string
  bootstrapServers: string[]
  securityProtocol: string
  authentication: string
  username: string
  tlsEnabled: boolean
  status: BrokerStatus
  workerCount: number
  topicCount: number
  subscriptionCount: number
  latencyMs: number
  availableBrokers: string
}

export interface KafkaTopic {
  id: string
  name: string
  brokerId: string
  partitions: number
  replicationFactor: number
  retention: string
  cleanupPolicy: string
  compression: string
  maxMessageSize: string
  status: TopicStatus
  subscriptionStatus: SubscriptionStatus
  consumerGroup?: string
  workerIds: string[]
  messageCount: string
  messageRate: number
  lastMessage: string
}

export interface KafkaMessage {
  id: string
  topic: string
  partition: number
  offset: number
  timestamp: string
  key: string
  headers: Record<string, string>
  value: Record<string, unknown>
}

export interface DeliveryWorker {
  id: string
  name: string
  status: 'connected' | 'disconnected'
  brokerIds: string[]
  consumerGroups: string[]
  topicCount: number
  lastHeartbeat: string
}
