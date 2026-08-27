import { getAuthToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function authHeader(): HeadersInit {
  return {
    Authorization: `Bearer ${getAuthToken()}`,
    'Content-Type': 'application/json',
  }
}

// ── Rate Limits ───────────────────────────────────────────────────────────────

export interface RateLimitAPI {
  channel: string
  is_enabled: boolean
  max_requests: number
  window_unit: 'message'
  queue_behavior: 'delay' | 'reject'
  throttle_ms: number
  updated_at: string
}

export async function fetchRateLimits(): Promise<RateLimitAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/rate-limits`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Rate limits fetch error: ${res.status}`)
  return res.json()
}

export async function updateRateLimit(
  channel: string,
  data: Omit<RateLimitAPI, 'channel' | 'updated_at'>
): Promise<RateLimitAPI> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/rate-limits/${encodeURIComponent(channel)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Rate limit update error: ${res.status}`)
  return res.json()
}

// ── Retry Configs ─────────────────────────────────────────────────────────────

export interface RetryConfigAPI {
  id: number
  name: string
  description: string | null
  max_retries: number
  initial_delay_seconds: number
  final_action: 'drop' | 'dead_letter' | 'alert'
  enabled: boolean
  created_at: string
  updated_at: string
}

export type RetryConfigUpdateAPI = Pick<
  RetryConfigAPI,
  'enabled' | 'max_retries' | 'initial_delay_seconds' | 'final_action'
>

export async function fetchRetryConfigs(): Promise<RetryConfigAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/retry-configs`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Retry configs fetch error: ${res.status}`)
  return res.json()
}

export async function updateRetryConfig(
  channel: string,
  data: RetryConfigUpdateAPI
): Promise<RetryConfigAPI> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/retry-configs/${encodeURIComponent(channel)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Retry config update error: ${res.status}`)
  return res.json()
}

// ── Channel Configs ───────────────────────────────────────────────────────────

export interface ChannelCapabilityAPI {
  key: string
  label: string
  description: string
  enabled: boolean
}

export interface ChannelConfigAPI {
  channel: string
  enabled: boolean
  capabilities: ChannelCapabilityAPI[]
  updated_at: string
}

export type ChannelConfigUpdateAPI = Pick<ChannelConfigAPI, 'enabled' | 'capabilities'>

export async function fetchChannelConfigs(): Promise<ChannelConfigAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/channel-configs`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Channel configs fetch error: ${res.status}`)
  return res.json()
}

export async function updateChannelConfig(
  channel: string,
  data: ChannelConfigUpdateAPI
): Promise<ChannelConfigAPI> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/channel-configs/${encodeURIComponent(channel)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Channel config update error: ${res.status}`)
  return res.json()
}

// ── Channel Accounts ──────────────────────────────────────────────────────────

export interface ChannelAccountAPI {
  id: string
  channel: string
  name: string
  is_default: boolean
  enabled: boolean
  config: Record<string, string>
  created_at: string
  updated_at: string
}

export type ChannelAccountCreateAPI = Pick<
  ChannelAccountAPI,
  'channel' | 'name' | 'is_default' | 'enabled' | 'config'
>

export type ChannelAccountUpdateAPI = Pick<
  ChannelAccountAPI,
  'name' | 'is_default' | 'enabled' | 'config'
>

export async function fetchAccounts(channel?: string): Promise<ChannelAccountAPI[]> {
  const url = new URL(`${API_BASE}/api/v1/delivery/accounts`)
  if (channel) url.searchParams.set('channel', channel)
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Accounts fetch error: ${res.status}`)
  return res.json()
}

export async function createAccount(data: ChannelAccountCreateAPI): Promise<ChannelAccountAPI> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/accounts`, {
    method: 'POST',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Account create error: ${res.status}`)
  return res.json()
}

export async function updateAccount(
  id: string,
  data: ChannelAccountUpdateAPI
): Promise<ChannelAccountAPI> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/accounts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Account update error: ${res.status}`)
  return res.json()
}

export async function deleteAccount(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/delivery/accounts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (!res.ok) throw new Error(`Account delete error: ${res.status}`)
}
