'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PayloadTab = 'overview' | 'request' | 'response'

interface LogPayloadViewerProps {
  overview?: React.ReactNode
  request?: Record<string, unknown>
  response?: Record<string, unknown>
}

function JsonBlock({ data }: { data: Record<string, unknown> }) {
  const [copied, setCopied] = useState(false)
  const json = JSON.stringify(data, null, 2)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(json)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        className="absolute top-2 right-2 h-6 px-2 text-xs gap-1"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Copied' : 'Copy JSON'}
      </Button>
      <pre className="bg-muted/50 border border-border rounded-md p-3 pt-8 text-xs font-mono text-foreground overflow-x-auto max-h-[200px] overflow-y-auto leading-relaxed">
        {json}
      </pre>
    </div>
  )
}

export function LogPayloadViewer({ overview, request, response }: LogPayloadViewerProps) {
  const [tab, setTab] = useState<PayloadTab>('overview')

  const tabs: { value: PayloadTab; label: string }[] = [
    { value: 'overview', label: 'Overview' },
    { value: 'request', label: 'Request' },
    { value: 'response', label: 'Response' },
  ]

  return (
    <div className="mt-3">
      <div className="flex items-center gap-0 border-b border-border mb-3">
        {tabs.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              'relative px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              tab === t.value ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t.label}
            {tab === t.value && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
          </button>
        ))}
      </div>

      {tab === 'overview' && <div className="space-y-1">{overview}</div>}
      {tab === 'request' && (request ? <JsonBlock data={request} /> : <p className="text-xs text-muted-foreground">No request payload available.</p>)}
      {tab === 'response' && (response ? <JsonBlock data={response} /> : <p className="text-xs text-muted-foreground">No response payload available.</p>)}
    </div>
  )
}
