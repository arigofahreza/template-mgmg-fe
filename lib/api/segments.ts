import { getAuthToken } from '@/lib/auth'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

export interface Segment {
  id: string
  nama_template: string
  kanal: string
  kode_segmen: string | null
  subject: string | null
  body: string
  is_active: boolean
  created_at: string
}

export interface SegmentCreate {
  nama_template: string
  kanal: string
  kode_segmen?: string | null
  subject?: string | null
  body: string
  is_active?: boolean
}

function headers(): HeadersInit {
  return {
    Authorization: `Bearer ${getAuthToken()}`,
    'Content-Type': 'application/json',
  }
}

export async function fetchTemplates(): Promise<Segment[]> {
  const res = await fetch(`${API_BASE}/api/v1/templates`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Fetch templates error: ${res.status}`)
  return res.json()
}

export async function createSegment(data: SegmentCreate): Promise<Segment> {
  const res = await fetch(`${API_BASE}/api/v1/templates`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Create segment error: ${res.status}`)
  return res.json()
}

export async function deleteTemplate(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/templates/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (!res.ok) throw new Error(`Delete segment error: ${res.status}`)
}
