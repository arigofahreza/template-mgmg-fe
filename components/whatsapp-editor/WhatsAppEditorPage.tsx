'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save, SendHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { WhatsAppPreview } from './WhatsAppPreview'
import { useTemplates } from '@/lib/store/TemplateContext'
import { extractVariables } from '@/lib/utils'
import { createSegment } from '@/lib/api/segments'
import { toast } from 'sonner'
import Link from 'next/link'

const waSchema = z.object({
  name: z.string().min(1, 'Required'),
  category: z.enum(['marketing', 'utility', 'authentication']),
  message: z.string().min(1, 'Message is required').max(1024, 'Max 1024 characters'),
})
type WAFormData = z.infer<typeof waSchema>

interface WhatsAppEditorPageProps {
  templateId?: string
}

const VARIABLES = ['name', 'order_id', 'amount', 'date', 'company', 'otp', 'minutes', 'link', 'invoice_number', 'delivery_date']

export function WhatsAppEditorPage({ templateId }: WhatsAppEditorPageProps) {
  const router = useRouter()
  const { state } = useTemplates()
  const existing = templateId ? state.whatsappTemplates.find(t => t.id === templateId) : undefined
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')
  const [message, setMessage] = useState(
    existing?.message ?? 'Hello {{name}},\n\nYour order {{order_id}} has been confirmed.\n\nThank you!'
  )
  const [kodeSegmen, setKodeSegmen] = useState('')

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<WAFormData>({
    resolver: zodResolver(waSchema),
    defaultValues: {
      name: existing?.name ?? '',
      category: existing?.category ?? 'utility',
      message: existing?.message ?? 'Hello {{name}},\n\nYour order {{order_id}} has been confirmed.\n\nThank you!',
    },
  })

  const charCount = message.length
  const variables = extractVariables(message)

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('wa-message') as HTMLTextAreaElement
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const newValue = message.slice(0, start) + `{{${variable}}}` + message.slice(end)
    setMessage(newValue)
    setValue('message', newValue)
    setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + variable.length + 4; textarea.focus() }, 0)
  }

  const save = async (status: 'draft' | 'active') => {
    handleSubmit(async (data) => {
      setIsSaving(true)
      try {
        await createSegment({
          nama_template: data.name,
          kanal: 'whatsapp',
          kode_segmen: kodeSegmen || null,
          body: data.message,
          is_active: status === 'active',
        })
        toast.success(status === 'active' ? 'Segment published!' : 'Draft saved')
        router.push('/templates')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Save failed')
      } finally {
        setIsSaving(false)
      }
    })()
  }

  const EditorPanel = (
    <div className="space-y-4 p-4 overflow-y-auto h-full">
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Segment Name *</Label>
        <Input className="h-8 text-sm" placeholder="e.g. Order Confirmation" {...register('name')} />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Segment Code</Label>
        <Input
          className="h-8 text-sm"
          placeholder="e.g. SEG_ORDER_CONFIRM"
          value={kodeSegmen}
          onChange={(e) => setKodeSegmen(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Category</Label>
        <Select defaultValue={existing?.category ?? 'utility'} onValueChange={(v) => setValue('category', v as WAFormData['category'])}>
          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="marketing">Marketing</SelectItem>
            <SelectItem value="utility">Utility</SelectItem>
            <SelectItem value="authentication">Authentication</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Variables */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Insert Variable</Label>
        <div className="flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button key={v} type="button" onClick={() => insertVariable(v)} className="inline-flex items-center px-2 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary text-xs font-mono hover:bg-primary/15 transition-colors dark:bg-primary/20 dark:text-primary/80 dark:border-primary/30">
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">Message *</Label>
          <span className={`text-xs ${charCount > 900 ? 'text-amber-500' : 'text-muted-foreground'}`}>{charCount} / 1024</span>
        </div>
        <Textarea
          id="wa-message"
          className="min-h-[200px] text-sm font-mono resize-none"
          placeholder="Hello {{name}},..."
          value={message}
          {...register('message', {
            onChange: (e) => setMessage(e.target.value),
          })}
        />
        {errors.message && <p className="text-destructive text-xs">{errors.message.message}</p>}
        <p className="text-xs text-muted-foreground">Use *bold*, _italic_, and &#123;&#123;variables&#125;&#125; in your message.</p>
      </div>

      {variables.length > 0 && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Detected Variables</Label>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((v) => (
              <span key={v} className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-xs font-mono text-muted-foreground">
                {`{{${v}}}`}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/templates"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">{existing ? 'Edit WhatsApp Segment' : 'Create WhatsApp Segment'}</h1>
            <p className="text-xs text-muted-foreground">Segment editor with live phone preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => save('draft')} disabled={isSaving}><Save className="h-3.5 w-3.5" /> Save Draft</Button>
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => save('active')} disabled={isSaving}>
            {isSaving ? <span className="animate-spin h-3.5 w-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" /> : <SendHorizontal className="h-3.5 w-3.5" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Desktop: 2-column */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-2">
        <div className="border-r border-border overflow-y-auto">{EditorPanel}</div>
        <div className="bg-muted/20"><WhatsAppPreview message={message} /></div>
      </div>

      {/* Mobile: tabs */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">{EditorPanel}</TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0 bg-muted/20"><WhatsAppPreview message={message} /></TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
