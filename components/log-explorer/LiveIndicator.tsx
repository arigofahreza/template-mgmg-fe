'use client'

import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LiveIndicatorProps {
  isLive: boolean
  autoRefresh: boolean
  onToggleAutoRefresh: () => void
  onManualRefresh: () => void
  isRefreshing: boolean
}

export function LiveIndicator({
  isLive,
  autoRefresh,
  onToggleAutoRefresh,
  onManualRefresh,
  isRefreshing,
}: LiveIndicatorProps) {
  return (
    <div className="flex items-center gap-3">
      {isLive && (
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Live</span>
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Auto refresh</span>
        <button
          onClick={onToggleAutoRefresh}
          className={cn(
            'relative inline-flex h-4 w-7 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            autoRefresh ? 'bg-primary' : 'bg-muted-foreground/30'
          )}
          aria-label={`Auto refresh ${autoRefresh ? 'on' : 'off'}`}
        >
          <span
            className={cn(
              'inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform duration-200',
              autoRefresh ? 'translate-x-3.5' : 'translate-x-0.5'
            )}
          />
        </button>
      </div>
      <button
        onClick={onManualRefresh}
        disabled={isRefreshing}
        className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
        aria-label="Refresh logs"
      >
        <motion.div animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }} transition={{ duration: 0.6, repeat: isRefreshing ? Infinity : 0, ease: 'linear' }}>
          <RefreshCw className="h-3.5 w-3.5" />
        </motion.div>
      </button>
    </div>
  )
}
