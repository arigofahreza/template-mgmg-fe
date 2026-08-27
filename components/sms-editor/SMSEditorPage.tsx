'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save, SendHorizontal, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SMSPreview } from './SMSPreview'
import { useTemplates } from '@/lib/store/TemplateContext'
import { cn } from '@/lib/utils'
import { calculateSMSSegments } from '@/lib/sms-utils'
import { createSegment } from '@/lib/api/segments'
import { toast } from 'sonner'
import Link from 'next/link'

const smsSchema = z.object({
  name: z.string().min(1, 'Required'),
  message: z.string().min(1, 'Message is required').max(918, 'Max 918 characters (6 SMS segments)'),
})
type SMSFormData = z.infer<typeof smsSchema>

interface SMSEditorPageProps {
  templateId?: string
}

const VARIABLES = ['company', 'otp', 'minutes', 'name', 'amount', 'due_date', 'ref_number', 'date', 'order_id', 'link']

export function SMSEditorPage({ templateId }: SMSEditorPageProps) {
  const router = useRouter()
  const { state } = useTemplates()
  const existing = templateId ? state.smsTemplates.find(t => t.id === templateId) : undefined
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')
  const [message, setMessage] = useState(
    existing?.message ?? 'Your {{company}} verification code is {{otp}}. Valid for {{minutes}} minutes.'
  )
  const [kodeSegmen, setKodeSegmen] = useState('')

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<SMSFormData>({
    resolver: zodResolver(smsSchema),
    defaultValues: {
      name: existing?.name ?? '',
      message: existing?.message ?? 'Your {{company}} verification code is {{otp}}. Valid for {{minutes}} minutes.',
    },
  })

  const { characterCount, segments, isUnicode } = calculateSMSSegments(message)

  const maxSingle = isUnicode ? 70 : 160
  const charProgress = (characterCount / maxSingle) * 100

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('sms-message') as HTMLTextAreaElement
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
          kanal: 'sms',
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
        <Input className="h-8 text-sm" placeholder="e.g. OTP Verification" {...register('name')} />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Segment Code</Label>
        <Input
          className="h-8 text-sm"
          placeholder="e.g. SEG_OTP"
          value={kodeSegmen}
          onChange={(e) => setKodeSegmen(e.target.value)}
        />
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
          <span className={cn('text-xs font-mono', characterCount > maxSingle * 0.9 ? 'text-amber-500' : 'text-muted-foreground')}>
            {characterCount} chars
          </span>
        </div>
        <Textarea
          id="sms-message"
          className="min-h-[140px] text-sm font-mono resize-none"
          placeholder="Your {{company}} verification code is {{otp}}."
          value={message}
          {...register('message', {
            onChange: (e) => setMessage(e.target.value),
          })}
        />
        {errors.message && <p className="text-destructive text-xs">{errors.message.message}</p>}

        {/* SMS stats */}
        <div className="bg-muted/50 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Characters</span>
            <span className="font-mono font-medium">{characterCount} / {maxSingle}</span>
          </div>
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', characterCount > maxSingle ? 'bg-destructive' : characterCount > maxSingle * 0.8 ? 'bg-amber-500' : 'bg-primary')}
              style={{ width: `${Math.min(charProgress, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">SMS Segments</span>
            <span className="font-mono font-medium">{segments}</span>
          </div>
          {isUnicode && (
            <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <Info className="h-3 w-3 flex-shrink-0" />
              <span>Message contains Unicode characters (max {70} chars per segment)</span>
            </div>
          )}
        </div>
      </div>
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
            <h1 className="text-sm font-semibold">{existing ? 'Edit SMS Segment' : 'Create SMS Segment'}</h1>
            <p className="text-xs text-muted-foreground">SMS editor with character counter and phone preview</p>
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

      {/* Desktop */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-2">
        <div className="border-r border-border overflow-y-auto">{EditorPanel}</div>
        <div className="bg-muted/20"><SMSPreview message={message} /></div>
      </div>

      {/* Mobile */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">{EditorPanel}</TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0 bg-muted/20"><SMSPreview message={message} /></TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
