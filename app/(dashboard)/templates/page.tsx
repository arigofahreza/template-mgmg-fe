'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Mail, MessageCircle, Smartphone, Search, Trash2, Copy, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/templates/EmptyState'
import { Segment, fetchTemplates, deleteTemplate, createSegment } from '@/lib/api/segments'
import { toast } from 'sonner'
import { useRole } from '@/hooks/useRole'
import { cn } from '@/lib/utils'

type Channel = 'email' | 'whatsapp' | 'sms'

const CHANNEL_BADGE: Record<string, string> = {
  email: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  whatsapp: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  sms: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
}

const createLinks: Record<Channel, string> = {
  email: '/email-templates/new',
  whatsapp: '/whatsapp-templates/new',
  sms: '/sms-templates/new',
}

export default function TemplatesPage() {
  const { isMaker } = useRole()
  const [activeTab, setActiveTab] = useState<Channel>('email')
  const [all, setAll] = useState<Segment[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchTemplates()
      setAll(data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load segments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    return all.filter(s => {
      if (s.kanal !== activeTab) return false
      if (search && !s.nama_template.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter === 'active' && !s.is_active) return false
      if (statusFilter === 'inactive' && s.is_active) return false
      return true
    })
  }, [all, activeTab, search, statusFilter])

  const handleDelete = async (seg: Segment) => {
    if (!confirm(`Delete segment "${seg.nama_template}"?`)) return
    try {
      await deleteTemplate(seg.id)
      toast.success('Segment deleted')
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const handleDuplicate = async (seg: Segment) => {
    try {
      await createSegment({
        nama_template: `${seg.nama_template} (Copy)`,
        kanal: seg.kanal,
        kode_segmen: seg.kode_segmen,
        subject: seg.subject,
        body: seg.body,
        is_active: false,
      })
      toast.success('Segment duplicated')
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Duplicate failed')
    }
  }

  const SegmentTable = ({ list }: { list: Segment[] }) => (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Name', 'Code', 'Subject', 'Status', 'Created', ''].map((h, i) => (
                <th key={i} className={cn(
                  'text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide',
                  i === 0 && 'pl-4',
                  i === 5 && 'pr-4 w-10',
                )}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 6 }).map((__, j) => (
                    <td key={j} className="py-3 px-3"><Skeleton className="h-3 w-full rounded" /></td>
                  ))}
                </tr>
              ))
            ) : list.map((seg) => (
              <tr key={seg.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors group">
                <td className="py-3 pl-4 px-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize', CHANNEL_BADGE[seg.kanal] ?? 'bg-muted text-muted-foreground')}>
                      {seg.kanal}
                    </span>
                    <span className="font-medium text-foreground">{seg.nama_template}</span>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs font-mono text-muted-foreground">{seg.kode_segmen ?? '—'}</td>
                <td className="py-3 px-3 text-xs text-muted-foreground truncate max-w-[200px]">{seg.subject ?? '—'}</td>
                <td className="py-3 px-3">
                  <span className={cn(
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                    seg.is_active
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
                  )}>
                    {seg.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-3 text-xs text-muted-foreground">
                  {new Date(seg.created_at).toLocaleDateString()}
                </td>
                <td className="py-3 px-3 pr-4">
                  {isMaker && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => handleDuplicate(seg)} className="gap-2">
                          <Copy className="h-3.5 w-3.5" /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleDelete(seg)} className="gap-2 text-destructive focus:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  const TabPanel = ({ channel, icon: Icon }: { channel: Channel; icon: typeof Mail }) => {
    const list = filtered
    const isEmpty = !loading && list.length === 0 && !search && statusFilter === 'all'
    const noMatch = !loading && list.length === 0 && (search || statusFilter !== 'all')
    return (
      <div className="space-y-4">
        {isEmpty ? (
          <EmptyState
            icon={Icon}
            title={`No ${channel} segments yet`}
            description={`Create your first ${channel} segment to get started.`}
            createHref={isMaker ? createLinks[channel] : undefined}
            createLabel={isMaker ? `Create ${channel.charAt(0).toUpperCase() + channel.slice(1)} Segment` : undefined}
          />
        ) : noMatch ? (
          <div className="text-center py-12 text-muted-foreground text-sm">No segments match your filters.</div>
        ) : (
          <SegmentTable list={list} />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Segments</h1>
          <p className="text-muted-foreground text-sm mt-1">Create and manage Email, WhatsApp, and SMS segments.</p>
        </div>
        {isMaker && (
          <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-9">
            <Link href={createLinks[activeTab]}>
              <Plus className="h-4 w-4" /> Create Segment
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-[280px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search segments..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="h-8 text-xs w-[120px]">
            <SelectValue placeholder="All status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">
          {filtered.length} segment{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Channel)}>
        <TabsList className="h-9">
          <TabsTrigger value="email" className="gap-2 text-xs">
            <Mail className="h-3.5 w-3.5" /> Email
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="gap-2 text-xs">
            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
          </TabsTrigger>
          <TabsTrigger value="sms" className="gap-2 text-xs">
            <Smartphone className="h-3.5 w-3.5" /> SMS
          </TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="mt-4">
          <TabPanel channel="email" icon={Mail} />
        </TabsContent>
        <TabsContent value="whatsapp" className="mt-4">
          <TabPanel channel="whatsapp" icon={MessageCircle} />
        </TabsContent>
        <TabsContent value="sms" className="mt-4">
          <TabPanel channel="sms" icon={Smartphone} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
