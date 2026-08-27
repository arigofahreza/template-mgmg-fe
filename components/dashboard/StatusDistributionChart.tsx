'use client'

import { motion } from 'framer-motion'
import { Pie, PieChart, Cell } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import type { StatusPoint } from '@/lib/types/dashboard'

// Hex colors — must be direct values, not hsl(var()) — SVG fill attr can't resolve nested CSS fns
const STATUS_HEX: Record<string, string> = {
  DELIVERED: '#22c55e',
  SENT:      '#3b82f6',
  OPENED:    '#16a34a',
  CLICKED:   '#2563eb',
  READ:      '#0891b2',
  FAILED:    '#ef4444',
  BOUNCED:   '#f97316',
  REJECTED:  '#dc2626',
  QUEUED:    '#a855f7',
  PENDING:   '#6b7280',
}

interface Props {
  data: StatusPoint[]
}

export function StatusDistributionChart({ data }: Props) {
  const chartConfig = Object.fromEntries(
    data.map(d => [
      d.status.toLowerCase(),
      { label: d.status, color: STATUS_HEX[d.status] ?? '#6b7280' },
    ])
  )

  const pieData = data.map(d => ({
    name: d.status.toLowerCase(),
    value: d.count,
    status: d.status,
    pct: d.pct,
  }))

  const total = data.reduce((s, d) => s + d.count, 0)

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Status Distribution</h2>
        <p className="text-xs text-muted-foreground">All-time notification outcomes</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
          >
            {pieData.map(entry => (
              <Cell
                key={entry.status}
                fill={STATUS_HEX[entry.status] ?? '#6b7280'}
              />
            ))}
          </Pie>
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => [
                  `${value} (${pieData.find(d => d.name === name)?.pct ?? 0}%)`,
                  String(name).toUpperCase(),
                ]}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent nameKey="name" />} />
        </PieChart>
      </ChartContainer>

      <p className="text-center text-xs text-muted-foreground mt-1">
        {total.toLocaleString('id-ID')} total notifications
      </p>
    </motion.div>
  )
}
