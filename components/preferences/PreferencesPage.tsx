'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Trash2, Pencil, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { Preference, PreferencesPage as PreferencesPageType, SegmentOption } from '@/lib/types/preferences'
import { fetchPreferences, fetchSegments, deletePreference } from '@/lib/api/preferences'
import { PreferenceFormDialog } from './PreferenceFormDialog'
import { useRole } from '@/hooks/useRole'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

const KANAL_BADGE: Record<string, string> = {
  email: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  sms: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  whatsapp: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

export function PreferencesPage() {
  const { isMaker } = useRole()
  const [data, setData] = useState<PreferencesPageType>({ data: [], total: 0, page: 1, page_size: PAGE_SIZE })
  const [segments, setSegments] = useState<SegmentOption[]>([])
  const [search, setSearch] = useState('')
  const [kanalFilter, setKanalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Preference | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchPreferences({
        search: search || undefined,
        kanal: kanalFilter || undefined,
        status: statusFilter !== '' ? Number(statusFilter) : undefined,
        page,
        page_size: PAGE_SIZE,
      })
      setData(result)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [search, kanalFilter, statusFilter, page])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    fetchSegments().then(setSegments).catch(() => {})
  }, [])

  const handleDelete = async (cif: string) => {
    if (!confirm(`Delete preference for CIF ${cif}?`)) return
    try {
      await deletePreference(cif)
      toast.success('Preference deleted')
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const handleEdit = (row: Preference) => {
    setEditTarget(row)
    setDialogOpen(true)
  }

  const handleCreate = () => {
    setEditTarget(null)
    setDialogOpen(true)
  }

  const totalPages = Math.ceil(data.total / PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Preferences</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage customer channel and segment preferences.
          </p>
        </div>
        {isMaker && (
          <Button onClick={handleCreate} className="gap-2 h-9">
            <Plus className="h-4 w-4" /> Add Preference
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-[320px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search CIF, email, phone..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <Select value={kanalFilter || '__all__'} onValueChange={(v) => { setKanalFilter(v === '__all__' ? '' : v); setPage(1) }}>
          <SelectTrigger className="h-8 text-xs w-[130px]">
            <SelectValue placeholder="All channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All channels</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="sms">SMS</SelectItem>
            <SelectItem value="whatsapp">WhatsApp</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter !== '' ? statusFilter : '__all__'} onValueChange={(v) => { setStatusFilter(v === '__all__' ? '' : v); setPage(1) }}>
          <SelectTrigger className="h-8 text-xs w-[120px]">
            <SelectValue placeholder="All status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All status</SelectItem>
            <SelectItem value="1">Active</SelectItem>
            <SelectItem value="0">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">
          {data.total.toLocaleString()} records
        </span>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {['CIF', 'ACCOUNT', 'PHONE', 'EMAIL', 'CHANNEL', 'SEGMENT', 'STATUS', ''].map((h, i) => (
                  <th key={i} className={cn('text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide', i === 0 && 'pl-4', i === 7 && 'pr-4 w-20')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="py-3 px-3"><Skeleton className="h-3 w-full rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : data.data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <Users className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No preferences found</p>
                  </td>
                </tr>
              ) : data.data.map((row) => (
                <tr key={row.cif} className="border-b border-border hover:bg-muted/30 transition-colors">
                  <td className="py-2.5 pl-4 px-3 text-xs font-mono font-medium">{row.cif}</td>
                  <td className="py-2.5 px-3 text-xs font-mono text-muted-foreground">{row.acct_no}</td>
                  <td className="py-2.5 px-3 text-xs font-mono text-muted-foreground">{row.no_hp}</td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground truncate max-w-[160px]">{row.email}</td>
                  <td className="py-2.5 px-3">
                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize', KANAL_BADGE[row.kanal_preferensi] ?? 'bg-muted text-muted-foreground')}>
                      {row.kanal_preferensi}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground">{row.segment_name ?? row.kode_segmen ?? '—'}</td>
                  <td className="py-2.5 px-3">
                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', row.status_langganan === 1 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400')}>
                      {row.status_langganan === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 pr-4">
                    {isMaker && (
                      <div className="flex items-center gap-1 justify-end">
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(row.cif)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
            <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <PreferenceFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={load}
        editTarget={editTarget}
        segments={segments}
      />
    </div>
  )
}
