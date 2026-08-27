import { getAuthToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function authHeader(): HeadersInit {
  return { Authorization: `Bearer ${getAuthToken()}` }
}

export type BrokerStatus = 'connected' | 'error' | 'disconnected'

export interface BrokerAPI {
  id: string
  name: string
  bootstrap_servers: string
  status: BrokerStatus
  cluster_id: string
  latency_ms: number
  topic_count: number
  security_protocol: string
}

export interface TopicAPI {
  name: string
  broker_id: string
  partitions: number
  replication_factor: number
  status: 'active' | 'error'
}

export interface MessageAPI {
  partition: number
  offset: number
  timestamp_ms: number
  key: string | null
  headers: Record<string, string>
  value: unknown
}

export async function fetchBrokers(): Promise<BrokerAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/kafka/brokers`, {
    headers: authHeader(),
  })
  if (!res.ok) throw new Error(`Brokers fetch error: ${res.status}`)
  return res.json()
}

export async function fetchTopics(brokerId: string): Promise<TopicAPI[]> {
  const res = await fetch(
    `${API_BASE}/api/v1/kafka/brokers/${encodeURIComponent(brokerId)}/topics`,
    { headers: authHeader() }
  )
  if (!res.ok) throw new Error(`Topics fetch error: ${res.status}`)
  return res.json()
}

export async function fetchMessages(
  topic: string,
  limit = 50,
  offsetReset: 'earliest' | 'latest' = 'latest'
): Promise<MessageAPI[]> {
  const url = new URL(`${API_BASE}/api/v1/kafka/topics/messages`)
  url.searchParams.set('topic', topic)
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('offset_reset', offsetReset)
  const res = await fetch(url.toString(), { headers: authHeader() })
  if (!res.ok) throw new Error(`Messages fetch error: ${res.status}`)
  return res.json()
}
