'use client'

import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Channel, LogFilters, LogStatus, PeriodFilter, PERIOD_OPTIONS, STATUS_OPTIONS } from '@/lib/store/log-types'
import { cn } from '@/lib/utils'

interface LogFilterBarProps {
  channel: Channel
  filters: LogFilters
  onFiltersChange: (f: Partial<LogFilters>) => void
}

function FilterButton({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children: React.ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5 font-normal border-border"
        >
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
  'custom': 'Custom',
}

export function LogFilterBar({ channel, filters, onFiltersChange }: LogFilterBarProps) {
  const statusOptions = STATUS_OPTIONS[channel]

  const moreFilters = channel === 'email'
    ? ['Recipient', 'Provider', 'Subject']
    : ['Recipient', 'Provider']

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Period */}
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

      {/* Status */}
      <FilterButton
        label="Status"
        value={filters.status === 'all' ? 'All' : filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}
      >
        {statusOptions.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onFiltersChange({ status: opt.value as LogStatus | 'all' })}
            className={cn('text-xs', filters.status === opt.value && 'font-medium text-primary')}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      {/* Template */}
      <FilterButton label="Template" value={filters.templateId === 'all' ? 'All' : filters.templateId}>
        <DropdownMenuItem onClick={() => onFiltersChange({ templateId: 'all' })} className={cn('text-xs', filters.templateId === 'all' && 'font-medium text-primary')}>All</DropdownMenuItem>
        <DropdownMenuSeparator />
        {(['OTP Verification', 'Payment Reminder', 'Order Confirmation', 'Welcome Email', 'Invoice Notification'] as const).map((name) => (
          <DropdownMenuItem key={name} onClick={() => onFiltersChange({ templateId: name })} className={cn('text-xs', filters.templateId === name && 'font-medium text-primary')}>
            {name}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      {/* More */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 font-normal border-border">
            <SlidersHorizontal className="h-3 w-3" />
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[220px] p-3">
          <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground mb-2 pb-0">Additional Filters</DropdownMenuLabel>
          <div className="space-y-2">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Recipient</p>
              <Input
                value={filters.recipient}
                onChange={(e) => onFiltersChange({ recipient: e.target.value })}
                placeholder={channel === 'email' ? 'user@example.com' : '+628...'}
                className="h-7 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Provider</p>
              <Input
                value={filters.provider}
                onChange={(e) => onFiltersChange({ provider: e.target.value })}
                placeholder="Twilio, SendGrid..."
                className="h-7 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            {channel === 'email' && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Subject</p>
                <Input
                  value={filters.subject}
                  onChange={(e) => onFiltersChange({ subject: e.target.value })}
                  placeholder="Invoice, Welcome..."
                  className="h-7 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
