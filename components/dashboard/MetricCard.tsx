'use client'

import { motion } from 'framer-motion'
import { staggerItem } from '@/lib/animations'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface MetricCardProps {
  label: string
  value: number
  trend?: number
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
}

export function MetricCard({ label, value, trend, icon: Icon, iconColor = 'text-violet-600', iconBg = 'bg-violet-50 dark:bg-violet-900/20' }: MetricCardProps) {
  const isPositive = trend !== undefined && trend >= 0

  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-xl p-5 flex items-start justify-between hover:border-border/80 hover:shadow-sm transition-all duration-200 cursor-default"
    >
      <div>
        <p className="text-sm text-muted-foreground mb-3">{label}</p>
        <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
        {trend !== undefined && (
          <div className={cn('flex items-center gap-1 mt-1.5 text-xs font-medium', isPositive ? 'text-emerald-600' : 'text-red-500')}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            <span>{Math.abs(trend)}% this month</span>
          </div>
        )}
      </div>
      <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0', iconBg)}>
        <Icon className={cn('h-4 w-4', iconColor)} />
      </div>
    </motion.div>
  )
}
