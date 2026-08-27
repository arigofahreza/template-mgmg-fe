'use client'

import { motion } from 'framer-motion'
import {
  Bar, BarChart, CartesianGrid, XAxis, YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import { staggerItem } from '@/lib/animations'
import type { ChannelPerf } from '@/lib/types/dashboard'

const chartConfig = {
  delivered: { label: 'Delivered', color: 'hsl(var(--chart-2))' },
  failed: { label: 'Failed', color: 'hsl(var(--chart-5))' },
  bounced: { label: 'Bounced', color: 'hsl(var(--chart-4))' },
}

const CHANNEL_LABEL: Record<string, string> = {
  email: 'Email',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
}

interface Props {
  data: ChannelPerf[]
}

export function ChannelPerformanceChart({ data }: Props) {
  const mapped = data.map(d => ({
    ...d,
    channel: CHANNEL_LABEL[d.channel] ?? d.channel,
  }))

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-foreground">Channel Performance</h2>
        <p className="text-xs text-muted-foreground">Delivered / failed / bounced per channel</p>
      </div>

      <ChartContainer config={chartConfig} className="h-[200px] w-full">
        <BarChart
          data={mapped}
          layout="vertical"
          margin={{ top: 0, right: 8, bottom: 0, left: 24 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="channel" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={72} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="delivered" stackId="a" fill="hsl(var(--chart-2))" radius={[0, 0, 0, 0]} />
          <Bar dataKey="failed" stackId="a" fill="hsl(var(--chart-5))" radius={[0, 0, 0, 0]} />
          <Bar dataKey="bounced" stackId="a" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartContainer>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {data.map(d => (
          <div key={d.channel} className="text-center">
            <p className="text-lg font-bold tabular-nums text-foreground">{d.delivery_rate}%</p>
            <p className="text-[10px] text-muted-foreground capitalize">{d.channel} rate</p>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
