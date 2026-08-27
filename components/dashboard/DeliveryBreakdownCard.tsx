'use client'

import { motion } from 'framer-motion'
import { Mail, MessageCircle, Smartphone } from 'lucide-react'
import { staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'
import type { ChannelPerf } from '@/lib/types/dashboard'

const CHANNEL_META: Record<string, { label: string; icon: React.ElementType; bar: string; iconColor: string; iconBg: string }> = {
  email:     { label: 'Email',     icon: Mail,          bar: 'bg-primary',      iconColor: 'text-primary',    iconBg: 'bg-primary/10' },
  whatsapp:  { label: 'WhatsApp',  icon: MessageCircle, bar: 'bg-green-500',    iconColor: 'text-green-600',  iconBg: 'bg-green-50 dark:bg-green-900/20' },
  sms:       { label: 'SMS',       icon: Smartphone,    bar: 'bg-blue-500',     iconColor: 'text-blue-600',   iconBg: 'bg-blue-50 dark:bg-blue-900/20' },
}

interface Props {
  data: ChannelPerf[]
}

export function DeliveryBreakdownCard({ data }: Props) {
  const maxTotal = Math.max(...data.map(d => d.total), 1)

  return (
    <motion.div variants={staggerItem} className="bg-card border border-border rounded-xl p-6 flex flex-col">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-foreground">Channel Breakdown</h2>
        <p className="text-xs text-muted-foreground">Volume and delivery rate per channel</p>
      </div>

      <div className="flex flex-col gap-5 flex-1">
        {data.map(d => {
          const meta = CHANNEL_META[d.channel] ?? {
            label: d.channel,
            icon: Mail,
            bar: 'bg-muted-foreground',
            iconColor: 'text-muted-foreground',
            iconBg: 'bg-muted',
          }
          const Icon = meta.icon
          const barWidth = maxTotal > 0 ? Math.round((d.total / maxTotal) * 100) : 0

          return (
            <div key={d.channel} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0', meta.iconBg)}>
                    <Icon className={cn('h-4 w-4', meta.iconColor)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{meta.label}</p>
                    <p className="text-[11px] text-muted-foreground">{d.total.toLocaleString('id-ID')} sent</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={cn(
                    'text-base font-bold tabular-nums',
                    d.delivery_rate >= 90 ? 'text-green-600 dark:text-green-400'
                    : d.delivery_rate >= 70 ? 'text-yellow-600 dark:text-yellow-400'
                    : 'text-red-500 dark:text-red-400'
                  )}>
                    {d.delivery_rate}%
                  </p>
                  <p className="text-[10px] text-muted-foreground">delivery</p>
                </div>
              </div>

              {/* Progress bar — volume relative to max channel */}
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', meta.bar)}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              {/* Failed + Bounced mini detail */}
              <div className="flex gap-4 text-[10px] text-muted-foreground">
                <span>{d.delivered.toLocaleString('id-ID')} delivered</span>
                <span className="text-red-500/80">{d.failed.toLocaleString('id-ID')} failed</span>
                {d.bounced > 0 && <span className="text-orange-500/80">{d.bounced.toLocaleString('id-ID')} bounced</span>}
              </div>
            </div>
          )
        })}

        {data.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No channel data yet</p>
        )}
      </div>
    </motion.div>
  )
}
