'use client'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { emailTemplateSchema } from '@/lib/validations/email-template'
import type { editor } from 'monaco-editor'
import { ArrowLeft, Save, Eye, SendHorizontal, Columns2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MonacoEditorWrapper, DEFAULT_HTML } from './MonacoEditorWrapper'
import { EmailPreview } from './EmailPreview'
import { VariablePanel } from './VariablePanel'
import { useTemplates } from '@/lib/store/TemplateContext'
import { extractVariables } from '@/lib/utils'
import { createSegment } from '@/lib/api/segments'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import Link from 'next/link'

const formSchema = emailTemplateSchema.pick({
  name: true,
  subject: true,
  fromName: true,
  fromEmail: true,
  previewText: true,
})
type EmailFormData = z.infer<typeof formSchema>

interface EmailEditorPageProps {
  templateId?: string
}

export function EmailEditorPage({ templateId }: EmailEditorPageProps) {
  const router = useRouter()
  const { state } = useTemplates()
  const { theme } = useTheme()
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)

  const existing = templateId ? state.emailTemplates.find(t => t.id === templateId) : undefined
  const [html, setHtml] = useState(existing?.htmlContent ?? DEFAULT_HTML)
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')
  const [kodeSegmen, setKodeSegmen] = useState('')

  const { register, handleSubmit, control, formState: { errors } } = useForm<EmailFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: existing?.name ?? '',
      subject: existing?.subject ?? '',
      fromName: existing?.fromName ?? 'Team TemplateHub',
      fromEmail: existing?.fromEmail ?? 'noreply@example.com',
      previewText: existing?.previewText ?? '',
    },
  })

  const previewSubject = useWatch({ control, name: 'subject', defaultValue: existing?.subject ?? '' })
  const previewFromName = useWatch({ control, name: 'fromName', defaultValue: existing?.fromName ?? 'Team TemplateHub' })
  const previewFromEmail = useWatch({ control, name: 'fromEmail', defaultValue: existing?.fromEmail ?? 'noreply@example.com' })
  const variables = extractVariables(html)

  const handleInsertVariable = useCallback((variable: string) => {
    const editor = editorRef.current
    if (!editor) {
      navigator.clipboard.writeText(variable)
      toast.info(`${variable} copied — paste it in the editor`)
      return
    }
    const selection = editor.getSelection()
    if (!selection) return
    editor.executeEdits('insert-variable', [{ range: selection, text: variable }])
    editor.focus()
  }, [])

  const saveTemplate = async (status: 'draft' | 'active') => {
    if (!html.trim()) {
      toast.error('HTML content is required')
      return
    }
    return new Promise<void>((resolve, reject) => {
      handleSubmit(async (data) => {
        setIsSaving(true)
        try {
          await createSegment({
            nama_template: data.name,
            kanal: 'email',
            kode_segmen: kodeSegmen || null,
            subject: data.subject,
            body: html,
            is_active: status === 'active',
          })
          toast.success(status === 'active' ? 'Segment published!' : 'Draft saved')
          router.push('/templates')
          resolve()
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Save failed')
          reject(err)
        } finally {
          setIsSaving(false)
        }
      }, reject)()
    })
  }

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/templates"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">{existing ? 'Edit Email Segment' : 'Create Email Segment'}</h1>
            <p className="text-xs text-muted-foreground">HTML editor with live preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => saveTemplate('draft')} disabled={isSaving}>
            <Save className="h-3.5 w-3.5" /> Save Draft
          </Button>
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => saveTemplate('active')} disabled={isSaving}>
            {isSaving ? <span className="animate-spin h-3.5 w-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" /> : <SendHorizontal className="h-3.5 w-3.5" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Desktop: 3-column layout */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-[280px_1fr_1fr]">
        {/* Config panel */}
        <div className="border-r border-border overflow-y-auto">
          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Segment Name *</Label>
              <Input className="h-8 text-sm" placeholder="e.g. Welcome Email" {...register('name')} />
              {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Segment Code</Label>
              <Input
                className="h-8 text-sm"
                placeholder="e.g. SEG_WELCOME"
                value={kodeSegmen}
                onChange={(e) => setKodeSegmen(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Subject Line *</Label>
              <Input className="h-8 text-sm" placeholder="e.g. Welcome to {{company}}!" {...register('subject')} />
              {errors.subject && <p className="text-destructive text-xs">{errors.subject.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">From Name</Label>
              <Input className="h-8 text-sm" placeholder="Team TemplateHub" {...register('fromName')} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">From Email</Label>
              <Input className="h-8 text-sm" placeholder="noreply@example.com" {...register('fromEmail')} />
              {errors.fromEmail && <p className="text-destructive text-xs">{errors.fromEmail.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Preview Text</Label>
              <Input className="h-8 text-sm" placeholder="Short preview shown in inbox..." {...register('previewText')} />
            </div>
          </div>
          <div className="border-t border-border">
            <VariablePanel variables={variables.length > 0 ? variables : undefined} onInsert={handleInsertVariable} />
          </div>
        </div>

        {/* Monaco editor */}
        <div className="border-r border-border min-h-0">
          <MonacoEditorWrapper
            value={html}
            onChange={setHtml}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            editorRef={editorRef}
            onInsertAtCursor={handleInsertVariable}
          />
        </div>

        {/* Live preview */}
        <div className="min-h-0">
          <EmailPreview
            html={html}
            subject={previewSubject}
            fromName={previewFromName}
            fromEmail={previewFromEmail}
          />
        </div>
      </div>

      {/* Mobile: tabs */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="gap-1.5 text-xs"><Columns2 className="h-3.5 w-3.5" />Editor</TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5 text-xs"><Eye className="h-3.5 w-3.5" />Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">
            <div className="p-4 space-y-3 border-b border-border">
              <Input placeholder="Segment name *" {...register('name')} />
              <Input placeholder="Segment code (optional)" value={kodeSegmen} onChange={(e) => setKodeSegmen(e.target.value)} />
              <Input placeholder="Subject line *" {...register('subject')} />
            </div>
            <div className="h-[60vh]">
              <MonacoEditorWrapper value={html} onChange={setHtml} theme={theme === 'dark' ? 'vs-dark' : 'light'} editorRef={editorRef} />
            </div>
          </TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0">
            <EmailPreview html={html} subject={previewSubject} fromName={previewFromName} fromEmail={previewFromEmail} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
