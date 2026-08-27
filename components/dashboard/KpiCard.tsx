'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'

function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0)
  const startRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    startRef.current = null
    const animate = (ts: number) => {
      if (startRef.current === null) startRef.current = ts
      const elapsed = ts - startRef.current
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [target, duration])

  return value
}

interface KpiCardProps {
  label: string
  value: number
  unit?: string
  subLabel?: string
  trend?: number
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
}

export function KpiCard({
  label,
  value,
  unit,
  subLabel,
  trend,
  icon: Icon,
  iconColor = 'text-primary',
  iconBg = 'bg-primary/10 dark:bg-primary/20',
}: KpiCardProps) {
  const displayed = useCountUp(value)
  const positive = trend !== undefined && trend >= 0

  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconBg)}>
          <Icon className={cn('h-5 w-5', iconColor)} />
        </div>
        {trend !== undefined && (
          <span className={cn(
            'flex items-center gap-0.5 text-xs font-medium',
            positive ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
          )}>
            {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums text-foreground">
          {displayed.toLocaleString('id-ID')}{unit}
        </p>
        <p className="text-sm font-medium text-foreground/80 mt-0.5">{label}</p>
        {subLabel && <p className="text-xs text-muted-foreground mt-0.5">{subLabel}</p>}
      </div>
    </motion.div>
  )
}
