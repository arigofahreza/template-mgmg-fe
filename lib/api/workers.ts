import { getAuthToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

function authHeader(): HeadersInit {
  return {
    Authorization: `Bearer ${getAuthToken()}`,
    'Content-Type': 'application/json',
  }
}

export type WorkerType = 'etl' | 'broadcast'

export interface WorkerAPI {
  id: string
  name: string
  worker_type: WorkerType
  topics: string[]
  description: string | null
  portainer_endpoint_id: number | null
  portainer_container_ids: string[]
  created_at: string
  updated_at: string
}

export interface WorkerCreatePayload {
  name: string
  worker_type: WorkerType
  topics?: string[]
  description?: string
  portainer_endpoint_id?: number | null
  portainer_container_ids?: string[]
}

export interface WorkerUpdatePayload {
  name?: string
  worker_type?: WorkerType
  description?: string | null
  portainer_endpoint_id?: number | null
  portainer_container_ids?: string[] | null
}

async function handleError(res: Response, fallback: string): Promise<never> {
  const err = await res.json().catch(() => ({})) as { detail?: string }
  throw new Error(err.detail ?? `${fallback}: ${res.status}`)
}

export async function fetchWorkers(): Promise<WorkerAPI[]> {
  const res = await fetch(`${API_BASE}/api/v1/workers`, { headers: authHeader() })
  if (!res.ok) return handleError(res, 'Workers fetch error')
  return res.json()
}

export async function createWorker(data: WorkerCreatePayload): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers`, {
    method: 'POST',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) return handleError(res, 'Create worker error')
  return res.json()
}

export async function updateWorker(id: string, data: WorkerUpdatePayload): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify(data),
  })
  if (!res.ok) return handleError(res, 'Update worker error')
  return res.json()
}

export async function updateWorkerTopics(id: string, topics: string[]): Promise<WorkerAPI> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}/topics`, {
    method: 'PUT',
    headers: authHeader(),
    body: JSON.stringify({ topics }),
  })
  if (!res.ok) return handleError(res, 'Update topics error')
  return res.json()
}

export async function restartWorker(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}/restart`, {
    method: 'POST',
    headers: authHeader(),
  })
  if (!res.ok) return handleError(res, 'Restart error')
}

export async function deleteWorker(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/workers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (!res.ok) return handleError(res, 'Delete worker error')
}
