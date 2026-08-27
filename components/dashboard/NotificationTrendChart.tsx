'use client'

import { motion } from 'framer-motion'
import {
  Area, AreaChart, CartesianGrid, XAxis, YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'
import type { TrendPoint } from '@/lib/types/dashboard'

const chartConfig = {
  total: { label: 'Total Sent', color: 'hsl(var(--chart-1))' },
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
  failed: { label: 'Failed', color: 'hsl(var(--chart-5))' },
}

const PERIODS = [7, 30, 90] as const

interface Props {
  data: TrendPoint[]
  period: 7 | 30 | 90
  onPeriodChange: (p: 7 | 30 | 90) => void
}

function formatDay(day: string) {
  const d = new Date(day)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

export function NotificationTrendChart({ data, period, onPeriodChange }: Props) {
  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Notification Trend</h2>
          <p className="text-xs text-muted-foreground">Sent vs delivered vs failed over time</p>
        </div>
        <div className="flex gap-1">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              className={cn(
                'text-xs px-3 py-1 rounded-md font-medium transition-colors',
                period === p
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {p}d
            </button>
          ))}
        </div>
      </div>

      <ChartContainer config={chartConfig} className="h-[220px] w-full">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gDelivered" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis
            dataKey="day"
            tickFormatter={formatDay}
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Area
            type="monotone"
            dataKey="total"
            stroke="hsl(var(--chart-1))"
            fill="url(#gTotal)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="delivered"
            stroke="hsl(var(--chart-2))"
            fill="url(#gDelivered)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="failed"
            stroke="hsl(var(--chart-5))"
            fill="none"
            strokeWidth={1.5}
            strokeDasharray="4 2"
          />
        </AreaChart>
      </ChartContainer>
    </motion.div>
  )
}
