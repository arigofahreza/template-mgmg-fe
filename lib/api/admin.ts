import { getAuthToken } from '@/lib/auth'
import type { AdminUser, PolicyRule, CreateUserPayload, UpdateUserPayload } from '@/lib/types/admin'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error((err as { detail?: string }).detail ?? 'Request failed')
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const adminApi = {
  // Users
  listUsers: () => req<AdminUser[]>('GET', '/api/v1/admin/users'),
  createUser: (payload: CreateUserPayload) => req<AdminUser>('POST', '/api/v1/admin/users', payload),
  updateUser: (id: string, payload: UpdateUserPayload) => req<AdminUser>('PUT', `/api/v1/admin/users/${id}`, payload),
  deactivateUser: (id: string) => req<void>('DELETE', `/api/v1/admin/users/${id}`),

  // Roles
  listRoles: () => req<string[]>('GET', '/api/v1/admin/roles'),
  createRole: (name: string) => req<{ name: string }>('POST', '/api/v1/admin/roles', { name }),
  deleteRole: (name: string) => req<void>('DELETE', `/api/v1/admin/roles/${name}`),

  // Policies
  listPolicies: () => req<PolicyRule[]>('GET', '/api/v1/admin/policies'),
  addPolicy: (rule: PolicyRule) => req<{ ok: boolean }>('POST', '/api/v1/admin/policies', rule),
  removePolicy: (rule: PolicyRule) => req<{ ok: boolean }>('DELETE', '/api/v1/admin/policies', rule),
}
