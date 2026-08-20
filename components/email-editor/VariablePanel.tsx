'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

const DEFAULT_VARIABLES = ['name', 'email', 'company', 'invoice_number', 'reset_link', 'cta_link', 'otp_code', 'amount', 'due_date', 'month']

interface VariablePanelProps {
  variables?: string[]
  onInsert: (variable: string) => void
}

export function VariablePanel({ variables = DEFAULT_VARIABLES, onInsert }: VariablePanelProps) {
  const [copied, setCopied] = useState<string | null>(null)

  const handleCopy = (variable: string) => {
    navigator.clipboard.writeText(`{{${variable}}}`)
    setCopied(variable)
    toast.success(`{{${variable}}} copied`)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Available Variables</p>
      </div>
      <div className="p-2 space-y-0.5">
        {variables.map((variable) => (
          <div
            key={variable}
            className="flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-muted group cursor-pointer transition-colors"
            onClick={() => onInsert(`{{${variable}}}`)}
          >
            <code className="text-xs font-mono text-violet-600 dark:text-violet-400">{`{{${variable}}}`}</code>
            <button
              onClick={(e) => { e.stopPropagation(); handleCopy(variable) }}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
              aria-label={`Copy {{${variable}}}`}
            >
              {copied === variable ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
