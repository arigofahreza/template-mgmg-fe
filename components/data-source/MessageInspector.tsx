'use client'

import React, { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { KafkaMessage } from '@/lib/store/kafka-types'

interface Props {
  message: KafkaMessage | null
  open: boolean
  onClose: () => void
}

type ViewMode = 'json' | 'raw'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      toast.success('Copied to clipboard')
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button onClick={copy} className="text-muted-foreground hover:text-foreground transition-colors">
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  )
}

function InfoRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground flex-shrink-0 w-28">{label}</span>
      <span className={cn('text-xs text-foreground text-right break-all', mono && 'font-mono')}>{value}</span>
    </div>
  )
}

export function MessageInspector({ message, open, onClose }: Props) {
  const [mode, setMode] = useState<ViewMode>('json')

  if (!message) return null

  const jsonStr = JSON.stringify(message.value, null, 2)
  const rawStr = JSON.stringify(message.value)

  const formattedTs = (() => {
    try { return new Date(message.timestamp).toLocaleString() } catch { return message.timestamp }
  })()

  return (
    <Sheet open={open} onOpenChange={v => { if (!v) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-5 py-4 border-b border-border flex-shrink-0">
          <SheetTitle className="text-sm">Message Inspector</SheetTitle>
          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
            <span className="font-mono">{message.topic}</span>
            <span>·</span>
            <span>Partition {message.partition}</span>
            <span>·</span>
            <span>Offset {message.offset.toLocaleString()}</span>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          {/* Metadata */}
          <div className="px-5 pt-5 pb-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Metadata</h4>
            <div className="rounded-lg border border-border bg-card">
              <InfoRow label="Timestamp" value={formattedTs} />
              <InfoRow label="Topic" value={<span className="font-mono">{message.topic}</span>} />
              <InfoRow label="Partition" value={message.partition} mono />
              <InfoRow label="Offset" value={message.offset.toLocaleString()} mono />
              <InfoRow label="Key" value={<span className="font-mono text-xs">{message.key}</span>} />
            </div>
          </div>

          {/* Headers */}
          {Object.keys(message.headers).length > 0 && (
            <div className="px-5 pb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Headers</h4>
              <div className="rounded-lg border border-border bg-card">
                {Object.entries(message.headers).map(([k, v]) => (
                  <InfoRow key={k} label={k} value={<span className="font-mono">{v}</span>} />
                ))}
              </div>
            </div>
          )}

          {/* Message payload */}
          <div className="px-5 pb-5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</h4>
              <div className="flex items-center gap-2">
                <div className="flex rounded-md border border-border overflow-hidden text-xs">
                  {(['json', 'raw'] as ViewMode[]).map(m => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={cn(
                        'px-2.5 py-1 font-medium transition-colors',
                        mode === m ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {m.toUpperCase()}
                    </button>
                  ))}
                </div>
                <CopyButton text={mode === 'json' ? jsonStr : rawStr} />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-muted/50">
                <span className="text-xs text-muted-foreground font-mono">payload</span>
                <span className="text-xs text-muted-foreground">read-only · inspection consumer</span>
              </div>
              <pre className="p-3 text-xs font-mono text-foreground overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                {mode === 'json' ? jsonStr : rawStr}
              </pre>
            </div>

            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 flex-shrink-0" />
              Read-only — no messages will be acknowledged, committed, or modified.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
