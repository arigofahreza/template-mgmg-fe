'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { EmailTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { toast } from 'sonner'
import { useRole } from '@/hooks/useRole'

export default function EmailTemplatesPage() {
  const { state, dispatch } = useTemplates()
  const { isMaker } = useRole()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')

  const filtered = useMemo(() => {
    let list = [...state.emailTemplates]
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.subject.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter)
    list.sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.emailTemplates, search, statusFilter, sortBy])

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_EMAIL', payload: id })
    toast.success('Template deleted')
  }

  const handleDuplicate = (template: EmailTemplate) => {
    const copy: EmailTemplate = {
      ...template,
      id: generateId('email'),
      name: `${template.name} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    dispatch({ type: 'ADD_EMAIL', payload: copy })
    toast.success('Template duplicated')
  }

  const handleArchive = (id: string) => {
    const tpl = state.emailTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_EMAIL', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Email Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create and manage reusable HTML email templates.</p>
        </div>
        {isMaker && (
          <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-9">
            <Link href="/email-templates/new">
              <Plus className="h-4 w-4" /> Create Template
            </Link>
          </Button>
        )}
      </div>

      <TemplateToolbar
        search={search} onSearchChange={setSearch}
        statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
        sortBy={sortBy} onSortByChange={setSortBy}
        count={filtered.length}
      />

      {filtered.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState
          icon={Mail}
          title="No email templates yet"
          description="Create your first HTML email template to get started with your communication workflows."
          createHref={isMaker ? "/email-templates/new" : undefined}
          createLabel={isMaker ? "Create Email Template" : undefined}
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
      ) : (
        <TemplateTable
          templates={filtered}
          channel="email"
          onDelete={handleDelete}
          onDuplicate={(t) => handleDuplicate(t as EmailTemplate)}
          onArchive={handleArchive}
          editBasePath="/email-templates"
        />
      )}
    </div>
  )
}
