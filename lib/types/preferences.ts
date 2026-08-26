export type KanalPreferensi = 'email' | 'sms' | 'whatsapp'

export interface Preference {
  cif: string
  acct_no: string
  no_hp: string
  email: string
  kanal_preferensi: KanalPreferensi
  status_langganan: 0 | 1
  kode_segmen: string | null
  segment_id: string | null
  segment_name?: string | null | undefined
}

export interface SegmentOption {
  id: string
  nama_template: string
  kanal: string
  kode_segmen: string | null
}

export interface PreferencesPage {
  data: Preference[]
  total: number
  page: number
  page_size: number
}

export interface PreferenceFormData {
  cif: string
  acct_no: string
  no_hp: string
  email: string
  kanal_preferensi: KanalPreferensi
  status_langganan: 0 | 1
  kode_segmen: string | null
  segment_id: string | null
}

export interface FetchPreferencesParams {
  search?: string
  kanal?: string
  status?: number
  page: number
  page_size?: number
}
