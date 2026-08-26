'use client'

import { Check, Loader2, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  enabled: boolean
  loading: boolean
  locked: boolean
  onToggle: () => void
}

export function PermissionCell({ enabled, loading, locked, onToggle }: Props) {
  return (
    <button
      onClick={onToggle}
      disabled={loading || locked}
      aria-pressed={enabled}
      className={cn(
        'h-6 w-6 rounded border-2 flex items-center justify-center transition-all',
        enabled
          ? 'bg-green-500 border-green-500 dark:bg-green-600 dark:border-green-600'
          : 'bg-transparent border-border hover:border-muted-foreground',
        locked && 'opacity-40 cursor-not-allowed',
        !locked && !loading && 'cursor-pointer'
      )}
    >
      {loading ? (
        <Loader2 className="h-3 w-3 text-white animate-spin" />
      ) : locked ? (
        <Lock className="h-3 w-3 text-muted-foreground" />
      ) : enabled ? (
        <Check className="h-3 w-3 text-white" strokeWidth={3} />
      ) : null}
    </button>
  )
}
