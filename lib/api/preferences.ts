import { getAuthToken } from '@/lib/auth'
import {
  Preference,
  PreferencesPage,
  SegmentOption,
  PreferenceFormData,
  FetchPreferencesParams,
} from '@/lib/types/preferences'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'

export async function fetchPreferences(params: FetchPreferencesParams): Promise<PreferencesPage> {
  const token = getAuthToken()
  const qs = new URLSearchParams()

  if (params.search) qs.set('search', params.search)
  if (params.kanal) qs.set('kanal', params.kanal)
  if (params.status !== undefined) qs.set('status', String(params.status))
  qs.set('page', String(params.page))
  qs.set('page_size', String(params.page_size ?? 50))

  const res = await fetch(`${API_BASE}/api/v1/preferences?${qs.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) throw new Error(`Preferences API error: ${res.status}`)
  return res.json() as Promise<PreferencesPage>
}

export async function fetchSegments(): Promise<SegmentOption[]> {
  const token = getAuthToken()

  const res = await fetch(`${API_BASE}/api/v1/preferences/segments`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) throw new Error(`Segments API error: ${res.status}`)
  return res.json() as Promise<SegmentOption[]>
}

export async function createPreference(data: PreferenceFormData): Promise<Preference> {
  const token = getAuthToken()

  const res = await fetch(`${API_BASE}/api/v1/preferences`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...data,
      kode_segmen: data.kode_segmen || null,
      segment_id: data.segment_id || null,
    }),
  })

  if (!res.ok) throw new Error(`Create preference error: ${res.status}`)
  return res.json() as Promise<Preference>
}

export async function updatePreference(
  cif: string,
  data: Omit<PreferenceFormData, 'cif'>
): Promise<Preference> {
  const token = getAuthToken()

  const res = await fetch(`${API_BASE}/api/v1/preferences/${encodeURIComponent(cif)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...data,
      kode_segmen: data.kode_segmen || null,
      segment_id: data.segment_id || null,
    }),
  })

  if (!res.ok) throw new Error(`Update preference error: ${res.status}`)
  return res.json() as Promise<Preference>
}

export async function deletePreference(cif: string): Promise<void> {
  const token = getAuthToken()

  const res = await fetch(`${API_BASE}/api/v1/preferences/${encodeURIComponent(cif)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) throw new Error(`Delete preference error: ${res.status}`)
}
