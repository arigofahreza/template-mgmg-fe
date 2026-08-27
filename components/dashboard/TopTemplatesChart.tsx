'use client'

import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'
import type { TopTemplate } from '@/lib/types/dashboard'

const CHANNEL_BADGE: Record<string, string> = {
  email: 'bg-primary/10 text-primary',
  whatsapp: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  sms: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
}

const chartConfig = {
  total: { label: 'Total Sent', color: 'hsl(var(--chart-1))' },
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
}

interface Props {
  data: TopTemplate[]
}

type MappedTemplate = TopTemplate & { short: string }

export function TopTemplatesChart({ data }: Props) {
  const mapped: MappedTemplate[] = data.map(d => ({
    ...d,
    short: d.nama_template.length > 20 ? d.nama_template.slice(0, 18) + '…' : d.nama_template,
  }))

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Top Templates</h2>
        <p className="text-xs text-muted-foreground">Most used by send volume</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <BarChart
          data={mapped}
          layout="vertical"
          margin={{ top: 0, right: 8, bottom: 0, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="short"
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={110}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name, item) => {
                  const tpl = item.payload as MappedTemplate
                  return [
                    `${value} (${tpl.delivery_rate}% delivered)`,
                    name === 'total' ? 'Sent' : 'Delivered',
                  ]
                }}
              />
            }
          />
          <Bar dataKey="total" fill="hsl(var(--chart-1))" radius={[0, 2, 2, 0]} barSize={12} />
          <Bar dataKey="delivered" fill="hsl(var(--chart-2))" radius={[0, 2, 2, 0]} barSize={8} />
        </BarChart>
      </ChartContainer>

      <div className="mt-3 space-y-1.5">
        {data.map((d, i) => (
          <div key={d.template_id} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground w-4 text-right flex-shrink-0">{i + 1}.</span>
              <span className="truncate text-foreground/90 font-medium">{d.nama_template}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {d.channel && (
                <span className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-medium capitalize',
                  CHANNEL_BADGE[d.channel] ?? 'bg-muted text-muted-foreground'
                )}>
                  {d.channel}
                </span>
              )}
              <span className="text-muted-foreground tabular-nums">{d.total.toLocaleString('id-ID')}</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
