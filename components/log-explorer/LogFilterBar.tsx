'use client'

import { ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { LogFilters, LogStatus, PeriodFilter, PERIOD_OPTIONS, STATUS_OPTIONS } from '@/lib/store/log-types'
import { cn } from '@/lib/utils'

interface LogFilterBarProps {
  filters: LogFilters
  onFiltersChange: (f: Partial<LogFilters>) => void
}

function FilterButton({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 font-normal border-border">
          <span className="text-muted-foreground">{label}:</span>
          <span className="font-medium">{value}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground ml-0.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[160px]">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  'last-15m': 'Last 15 min',
  'last-1h': 'Last hour',
  'last-6h': 'Last 6 hours',
  'last-24h': 'Last 24 hours',
  'last-7d': 'Last 7 days',
}

export function LogFilterBar({ filters, onFiltersChange }: LogFilterBarProps) {
  const statusLabel = filters.status === 'all'
    ? 'All'
    : STATUS_OPTIONS.find(o => o.value === filters.status)?.label ?? filters.status

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <FilterButton label="Period" value={PERIOD_LABELS[filters.period]}>
        {PERIOD_OPTIONS.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onFiltersChange({ period: opt.value })}
            className={cn('text-xs', filters.period === opt.value && 'font-medium text-primary')}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      <FilterButton label="Status" value={statusLabel}>
        {STATUS_OPTIONS.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onFiltersChange({ status: opt.value as LogStatus | 'all' })}
            className={cn('text-xs', filters.status === opt.value && 'font-medium text-primary')}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </FilterButton>
    </div>
  )
}
