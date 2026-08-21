'use client'

import { cn } from '@/lib/utils'
import { LogStatus } from '@/lib/store/log-types'
import { Check, Clock, AlertTriangle, X, Loader2, RefreshCw, Mail, MousePointer } from 'lucide-react'

interface StatusConfig {
  icon: React.ReactNode
  label: string
  className: string
}

const STATUS_CONFIG: Record<LogStatus, StatusConfig> = {
  queued:     { icon: <Clock className="h-3 w-3" />,          label: 'Queued',     className: 'text-zinc-500 dark:text-zinc-400' },
  processing: { icon: <Loader2 className="h-3 w-3 animate-spin" />, label: 'Processing', className: 'text-blue-500' },
  sending:    { icon: <RefreshCw className="h-3 w-3" />,       label: 'Sending',    className: 'text-blue-500' },
  sent:       { icon: <Check className="h-3 w-3" />,           label: 'Sent',       className: 'text-emerald-600 dark:text-emerald-400' },
  delivered:  { icon: <Check className="h-3 w-3" />,           label: 'Delivered',  className: 'text-emerald-600 dark:text-emerald-400' },
  read:       { icon: <Check className="h-3 w-3" />,           label: 'Read',       className: 'text-primary' },
  opened:     { icon: <Mail className="h-3 w-3" />,            label: 'Opened',     className: 'text-primary' },
  clicked:    { icon: <MousePointer className="h-3 w-3" />,    label: 'Clicked',    className: 'text-primary' },
  failed:     { icon: <AlertTriangle className="h-3 w-3" />,   label: 'Failed',     className: 'text-red-500' },
  rejected:   { icon: <X className="h-3 w-3" />,               label: 'Rejected',   className: 'text-red-500' },
  bounced:    { icon: <X className="h-3 w-3" />,               label: 'Bounced',    className: 'text-red-500' },
}

interface LogStatusBadgeProps {
  status: LogStatus
  showLabel?: boolean
}

export function LogStatusBadge({ status, showLabel = true }: LogStatusBadgeProps) {
  const config = STATUS_CONFIG[status]
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', config.className)}>
      {config.icon}
      {showLabel && <span>{config.label}</span>}
    </span>
  )
}
