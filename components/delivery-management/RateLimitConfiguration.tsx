'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Smartphone, Mail, Edit2, X } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { RateLimitConfig, DeliveryChannel, QueueBehavior } from '@/lib/store/delivery-types'
import { slideUp } from '@/lib/animations'

const CHANNEL_META: Record<DeliveryChannel, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  whatsapp: { label: 'WhatsApp', Icon: MessageCircle },
  sms: { label: 'SMS', Icon: Smartphone },
  email: { label: 'Email', Icon: Mail },
}

const QUEUE_OPTIONS: { value: QueueBehavior; label: string; desc: string }[] = [
  { value: 'delay', label: 'Delay', desc: 'Hold messages for the configured delay duration before sending' },
  { value: 'reject', label: 'Reject', desc: 'Immediately reject messages that exceed the limit' },
]

interface RateLimitConfigurationProps {
  configs: RateLimitConfig[]
  onChange: (configs: RateLimitConfig[]) => void
}

export function RateLimitConfiguration({ configs, onChange }: RateLimitConfigurationProps) {
  const [editing, setEditing] = useState<DeliveryChannel | null>(null)

  const activeCount = configs.filter(c => c.enabled).length

  const updateConfig = (channel: DeliveryChannel, partial: Partial<RateLimitConfig>) => {
    onChange(configs.map(c => c.channel === channel ? { ...c, ...partial } : c))
  }

  const editingConfig = editing ? configs.find(c => c.channel === editing) : null

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Channels', value: String(configs.length) },
          { label: 'Active', value: String(activeCount) },
        ].map(stat => (
          <div key={stat.label} className="bg-card border border-border rounded-lg px-4 py-3">
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className="text-lg font-semibold text-foreground mt-0.5 tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Channel', 'Status', 'Max Messages', 'Behavior', 'Delay (ms)', 'Actions'].map((h, i) => (
                <th key={h} className={cn(
                  'py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide',
                  i === 5 ? 'text-right px-5' : 'text-left px-4',
                  i === 0 && 'px-5',
                )}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {configs.map(config => {
              const { label, Icon } = CHANNEL_META[config.channel]
              const isEditing = editing === config.channel
              return (
                <tr
                  key={config.channel}
                  className={cn(
                    'border-b border-border last:border-0 transition-colors',
                    isEditing ? 'bg-primary/5' : 'hover:bg-muted/20'
                  )}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium text-foreground">{label}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className={cn('h-1.5 w-1.5 rounded-full', config.enabled ? 'bg-green-500' : 'bg-muted-foreground')} />
                      <span className={cn('text-xs', config.enabled ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground')}>
                        {config.enabled ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium text-foreground">
                    {config.limit.toLocaleString()} msg
                  </td>
                  <td className="px-4 py-3 text-muted-foreground capitalize">{config.queueBehavior}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs font-mono">
                    {config.queueBehavior === 'delay'
                      ? config.throttle_ms === 0 ? '—' : `${config.throttle_ms}ms`
                      : '—'}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(isEditing ? null : config.channel)}
                      className="h-7 px-2 text-xs"
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Inline editor */}
      <AnimatePresence>
        {editing && editingConfig && (
          <motion.div
            key={editing}
            variants={slideUp}
            initial="initial"
            animate="enter"
            exit="exit"
            className="bg-card border border-border rounded-xl overflow-hidden"
          >
            {/* Editor header */}
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                {(() => { const { Icon } = CHANNEL_META[editing]; return <Icon className="h-4 w-4 text-muted-foreground" /> })()}
                <h3 className="text-sm font-semibold text-foreground">{CHANNEL_META[editing].label} Rate Limit</h3>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setEditing(null)} aria-label="Close editor">
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Fields */}
            <div className="px-5 py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground" htmlFor={`rl-limit-${editing}`}>
                  Max messages
                </label>
                <Input
                  id={`rl-limit-${editing}`}
                  type="number"
                  value={editingConfig.limit}
                  onChange={e => updateConfig(editing, { limit: Math.max(1, +e.target.value) })}
                  className="h-8"
                  min={1}
                />
                <p className="text-xs text-muted-foreground">Maximum messages before rate limit applies</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground" htmlFor={`rl-queue-${editing}`}>
                  Behavior when limit exceeded
                </label>
                <Select
                  value={editingConfig.queueBehavior}
                  onValueChange={v => updateConfig(editing, { queueBehavior: v as QueueBehavior })}
                >
                  <SelectTrigger id={`rl-queue-${editing}`} className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {QUEUE_OPTIONS.map(o => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {QUEUE_OPTIONS.find(o => o.value === editingConfig.queueBehavior)?.desc}
                </p>
              </div>

              {editingConfig.queueBehavior === 'delay' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground" htmlFor={`rl-throttle-${editing}`}>
                    Delay duration (ms)
                  </label>
                  <Input
                    id={`rl-throttle-${editing}`}
                    type="number"
                    value={editingConfig.throttle_ms}
                    onChange={e => updateConfig(editing, { throttle_ms: Math.max(0, +e.target.value) })}
                    className="h-8"
                    min={0}
                    step={100}
                  />
                  <p className="text-xs text-muted-foreground">
                    {editingConfig.throttle_ms === 0
                      ? 'No delay applied'
                      : `Each delayed message waits ${editingConfig.throttle_ms}ms before sending`}
                  </p>
                </div>
              )}

              <div className={cn('flex items-center justify-between pt-2 border-t border-border', editingConfig.queueBehavior === 'delay' ? '' : 'sm:col-span-2')}>
                <div>
                  <p className="text-sm font-medium text-foreground">Enable rate limit</p>
                  <p className="text-xs text-muted-foreground">Apply throttling to this channel's outbound delivery</p>
                </div>
                <Switch
                  checked={editingConfig.enabled}
                  onCheckedChange={v => updateConfig(editing, { enabled: v })}
                  aria-label="Enable rate limit"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
