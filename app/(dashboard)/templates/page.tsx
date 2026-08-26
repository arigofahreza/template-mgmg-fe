'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Mail, MessageCircle, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { EmailTemplate, WhatsAppTemplate, SMSTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { calculateSMSSegments } from '@/lib/sms-utils'
import { toast } from 'sonner'
import { useRole } from '@/hooks/useRole'

type Channel = 'email' | 'whatsapp' | 'sms'

function useChannelState() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')
  const reset = () => { setSearch(''); setStatusFilter('all'); setSortBy('updatedAt') }
  return { search, setSearch, statusFilter, setStatusFilter, sortBy, setSortBy, reset }
}

export default function TemplatesPage() {
  const { state, dispatch } = useTemplates()
  const { isMaker } = useRole()
  const [activeTab, setActiveTab] = useState<Channel>('email')

  const email = useChannelState()
  const wa = useChannelState()
  const sms = useChannelState()

  const filteredEmail = useMemo(() => {
    let list = [...state.emailTemplates]
    if (email.search) list = list.filter(t => t.name.toLowerCase().includes(email.search.toLowerCase()) || t.subject.toLowerCase().includes(email.search.toLowerCase()))
    if (email.statusFilter !== 'all') list = list.filter(t => t.status === email.statusFilter)
    list.sort((a, b) => email.sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.emailTemplates, email.search, email.statusFilter, email.sortBy])

  const filteredWA = useMemo(() => {
    let list = [...state.whatsappTemplates]
    if (wa.search) list = list.filter(t => t.name.toLowerCase().includes(wa.search.toLowerCase()) || t.message.toLowerCase().includes(wa.search.toLowerCase()))
    if (wa.statusFilter !== 'all') list = list.filter(t => t.status === wa.statusFilter)
    list.sort((a, b) => wa.sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.whatsappTemplates, wa.search, wa.statusFilter, wa.sortBy])

  const filteredSMS = useMemo(() => {
    let list = [...state.smsTemplates]
    if (sms.search) list = list.filter(t => t.name.toLowerCase().includes(sms.search.toLowerCase()) || t.message.toLowerCase().includes(sms.search.toLowerCase()))
    if (sms.statusFilter !== 'all') list = list.filter(t => t.status === sms.statusFilter)
    list.sort((a, b) => sms.sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.smsTemplates, sms.search, sms.statusFilter, sms.sortBy])

  const handleDeleteEmail = (id: string) => { dispatch({ type: 'DELETE_EMAIL', payload: id }); toast.success('Template deleted') }
  const handleDuplicateEmail = (template: EmailTemplate) => {
    dispatch({ type: 'ADD_EMAIL', payload: { ...template, id: generateId('email'), name: `${template.name} (Copy)`, status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    toast.success('Template duplicated')
  }
  const handleArchiveEmail = (id: string) => {
    const tpl = state.emailTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_EMAIL', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  const handleDeleteWA = (id: string) => { dispatch({ type: 'DELETE_WHATSAPP', payload: id }); toast.success('Template deleted') }
  const handleDuplicateWA = (template: WhatsAppTemplate) => {
    dispatch({ type: 'ADD_WHATSAPP', payload: { ...template, id: generateId('wa'), name: `${template.name} (Copy)`, status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    toast.success('Template duplicated')
  }
  const handleArchiveWA = (id: string) => {
    const tpl = state.whatsappTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_WHATSAPP', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  const handleDeleteSMS = (id: string) => { dispatch({ type: 'DELETE_SMS', payload: id }); toast.success('Template deleted') }
  const handleDuplicateSMS = (template: SMSTemplate) => {
    const { segments, characterCount } = calculateSMSSegments(template.message)
    dispatch({ type: 'ADD_SMS', payload: { ...template, id: generateId('sms'), name: `${template.name} (Copy)`, status: 'draft', segments, characterCount, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    toast.success('Template duplicated')
  }
  const handleArchiveSMS = (id: string) => {
    const tpl = state.smsTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_SMS', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  const createLinks: Record<Channel, string> = {
    email: '/email-templates/new',
    whatsapp: '/whatsapp-templates/new',
    sms: '/sms-templates/new',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create and manage Email, WhatsApp, and SMS templates.</p>
        </div>
        {isMaker && (
          <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-9">
            <Link href={createLinks[activeTab]}>
              <Plus className="h-4 w-4" /> Create Template
            </Link>
          </Button>
        )}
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

        <TabsContent value="email" className="mt-4 space-y-4">
          <TemplateToolbar
            search={email.search} onSearchChange={email.setSearch}
            statusFilter={email.statusFilter} onStatusFilterChange={email.setStatusFilter}
            sortBy={email.sortBy} onSortByChange={email.setSortBy}
            count={filteredEmail.length}
          />
          {filteredEmail.length === 0 && !email.search && email.statusFilter === 'all' ? (
            <EmptyState icon={Mail} title="No email templates yet" description="Create your first HTML email template to get started." createHref={isMaker ? '/email-templates/new' : undefined} createLabel={isMaker ? 'Create Email Template' : undefined} />
          ) : filteredEmail.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
          ) : (
            <TemplateTable templates={filteredEmail} channel="email" onDelete={handleDeleteEmail} onDuplicate={(t) => handleDuplicateEmail(t as EmailTemplate)} onArchive={handleArchiveEmail} editBasePath="/email-templates" />
          )}
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-4 space-y-4">
          <TemplateToolbar
            search={wa.search} onSearchChange={wa.setSearch}
            statusFilter={wa.statusFilter} onStatusFilterChange={wa.setStatusFilter}
            sortBy={wa.sortBy} onSortByChange={wa.setSortBy}
            count={filteredWA.length}
          />
          {filteredWA.length === 0 && !wa.search && wa.statusFilter === 'all' ? (
            <EmptyState icon={MessageCircle} title="No WhatsApp templates yet" description="Create reusable WhatsApp message templates for your customer communications." createHref={isMaker ? '/whatsapp-templates/new' : undefined} createLabel={isMaker ? 'Create WhatsApp Template' : undefined} />
          ) : filteredWA.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
          ) : (
            <TemplateTable templates={filteredWA} channel="whatsapp" onDelete={handleDeleteWA} onDuplicate={(t) => handleDuplicateWA(t as WhatsAppTemplate)} onArchive={handleArchiveWA} editBasePath="/whatsapp-templates" />
          )}
        </TabsContent>

        <TabsContent value="sms" className="mt-4 space-y-4">
          <TemplateToolbar
            search={sms.search} onSearchChange={sms.setSearch}
            statusFilter={sms.statusFilter} onStatusFilterChange={sms.setStatusFilter}
            sortBy={sms.sortBy} onSortByChange={sms.setSortBy}
            count={filteredSMS.length}
          />
          {filteredSMS.length === 0 && !sms.search && sms.statusFilter === 'all' ? (
            <EmptyState icon={Smartphone} title="No SMS templates yet" description="Create reusable SMS message templates with automatic character counting." createHref={isMaker ? '/sms-templates/new' : undefined} createLabel={isMaker ? 'Create SMS Template' : undefined} />
          ) : filteredSMS.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
          ) : (
            <TemplateTable templates={filteredSMS} channel="sms" onDelete={handleDeleteSMS} onDuplicate={(t) => handleDuplicateSMS(t as SMSTemplate)} onArchive={handleArchiveSMS} editBasePath="/sms-templates" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
