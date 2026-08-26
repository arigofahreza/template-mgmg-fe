'use client'

import { cn } from '@/lib/utils'
import { LogStatus } from '@/lib/store/log-types'
import { Check, Clock, AlertTriangle, Truck } from 'lucide-react'

interface StatusConfig {
  icon: React.ReactNode
  label: string
  className: string
}

const STATUS_CONFIG: Record<LogStatus, StatusConfig> = {
  PENDING:   { icon: <Clock className="h-3 w-3" />,         label: 'Pending',   className: 'text-zinc-500 dark:text-zinc-400' },
  SENT:      { icon: <Check className="h-3 w-3" />,         label: 'Sent',      className: 'text-emerald-600 dark:text-emerald-400' },
  DELIVERED: { icon: <Truck className="h-3 w-3" />,         label: 'Delivered', className: 'text-primary' },
  FAILED:    { icon: <AlertTriangle className="h-3 w-3" />, label: 'Failed',    className: 'text-red-500' },
}

interface LogStatusBadgeProps {
  status: LogStatus | string
  showLabel?: boolean
}

export function LogStatusBadge({ status, showLabel = true }: LogStatusBadgeProps) {
  const config = STATUS_CONFIG[status as LogStatus] ?? {
    icon: <Clock className="h-3 w-3" />,
    label: status,
    className: 'text-zinc-500',
  }
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', config.className)}>
      {config.icon}
      {showLabel && <span>{config.label}</span>}
    </span>
  )
}
