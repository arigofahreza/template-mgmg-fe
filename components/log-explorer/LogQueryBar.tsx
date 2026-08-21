'use client'

import { Search, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface LogQueryBarProps {
  query: string
  onQueryChange: (q: string) => void
  onRunQuery: () => void
  isLoading: boolean
}

export function LogQueryBar({ query, onQueryChange, onRunQuery, isLoading }: LogQueryBarProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onRunQuery()
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search logs, recipient, template, status..."
          className="pl-9 h-9 text-sm font-mono bg-background"
          aria-label="Log search query"
        />
      </div>
      <Button
        onClick={onRunQuery}
        disabled={isLoading}
        size="sm"
        className="h-9 px-4 text-sm bg-primary hover:bg-primary/90 text-primary-foreground"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Running...
          </span>
        ) : (
          'Run Query'
        )}
      </Button>
    </div>
  )
}
