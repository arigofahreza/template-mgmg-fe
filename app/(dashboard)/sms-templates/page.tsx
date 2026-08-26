'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { SMSTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { calculateSMSSegments } from '@/lib/sms-utils'
import { toast } from 'sonner'
import { useRole } from '@/hooks/useRole'

export default function SMSTemplatesPage() {
  const { state, dispatch } = useTemplates()
  const { isMaker } = useRole()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')

  const filtered = useMemo(() => {
    let list = [...state.smsTemplates]
    if (search) {
      list = list.filter(t =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.message.toLowerCase().includes(search.toLowerCase())
      )
    }
    if (statusFilter !== 'all') {
      list = list.filter(t => t.status === statusFilter)
    }
    list.sort((a, b) =>
      sortBy === 'name'
        ? a.name.localeCompare(b.name)
        : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    return list
  }, [state.smsTemplates, search, statusFilter, sortBy])

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_SMS', payload: id })
    toast.success('Template deleted')
  }

  const handleDuplicate = (template: SMSTemplate) => {
    const { segments, characterCount } = calculateSMSSegments(template.message)
    const copy: SMSTemplate = {
      ...template,
      id: generateId('sms'),
      name: `${template.name} (Copy)`,
      status: 'draft',
      segments,
      characterCount,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    dispatch({ type: 'ADD_SMS', payload: copy })
    toast.success('Template duplicated')
  }

  const handleArchive = (id: string) => {
    const tpl = state.smsTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_SMS', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SMS Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create concise SMS communication templates.</p>
        </div>
        {isMaker && (
          <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-9">
            <Link href="/sms-templates/new">
              <Plus className="h-4 w-4" /> Create Template
            </Link>
          </Button>
        )}
      </div>

      <TemplateToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        count={filtered.length}
      />

      {filtered.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState
          icon={Smartphone}
          title="No SMS templates yet"
          description="Create reusable SMS message templates with automatic character counting and segment calculation."
          createHref={isMaker ? "/sms-templates/new" : undefined}
          createLabel={isMaker ? "Create SMS Template" : undefined}
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
      ) : (
        <TemplateTable
          templates={filtered}
          channel="sms"
          onDelete={handleDelete}
          onDuplicate={(t) => handleDuplicate(t as SMSTemplate)}
          onArchive={handleArchive}
          editBasePath="/sms-templates"
        />
      )}
    </div>
  )
}
