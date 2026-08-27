'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Smartphone, Mail, Edit2, X } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { RetryConfig, DeliveryChannel, FinalAction } from '@/lib/store/delivery-types'
import { slideUp } from '@/lib/animations'

const CHANNEL_META: Record<DeliveryChannel, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  whatsapp: { label: 'WhatsApp', Icon: MessageCircle },
  sms: { label: 'SMS', Icon: Smartphone },
  email: { label: 'Email', Icon: Mail },
}

const FINAL_ACTION_OPTIONS: { value: FinalAction; label: string; desc: string }[] = [
  { value: 'mark-failed', label: 'Mark as Failed', desc: 'Record the delivery as permanently failed.' },
  { value: 'discard', label: 'Discard', desc: 'Silently drop the message with no further action.' },
  { value: 'dead-letter', label: 'Dead Letter Queue', desc: 'Move to a dead-letter queue for manual review.' },
]

function formatDelay(s: number): string {
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.round(s / 60)}m`
  return `${(s / 3600).toFixed(1)}h`
}

interface RetryConfigurationProps {
  configs: RetryConfig[]
  onChange: (configs: RetryConfig[]) => void
}

export function RetryConfiguration({ configs, onChange }: RetryConfigurationProps) {
  const [editing, setEditing] = useState<DeliveryChannel | null>(null)

  const updateConfig = (channel: DeliveryChannel, partial: Partial<RetryConfig>) => {
    onChange(configs.map(c => c.channel === channel ? { ...c, ...partial } : c))
  }

  const editingConfig = editing ? configs.find(c => c.channel === editing) : null

  return (
    <div className="space-y-5">
      {/* Overview table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Channel', 'Retry', 'Attempts', 'Initial Delay', 'Final Action', 'Actions'].map((h, i) => (
                <th
                  key={h}
                  className={cn(
                    'py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide',
                    i === 5 ? 'text-right px-5' : 'text-left px-4',
                    i === 0 && 'px-5'
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {configs.map(config => {
              const { label, Icon } = CHANNEL_META[config.channel]
              return (
                <tr
                  key={config.channel}
                  className={cn(
                    'border-b border-border last:border-0 transition-colors',
                    editing === config.channel ? 'bg-primary/5' : 'hover:bg-muted/20'
                  )}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium text-foreground">{label}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs font-medium', config.enabled ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground')}>
                      {config.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-foreground font-medium">{config.maxAttempts}</td>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums">{formatDelay(config.initialDelay)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {FINAL_ACTION_OPTIONS.find(o => o.value === config.finalAction)?.label}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(editing === config.channel ? null : config.channel)}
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

      {/* Editor */}
      <AnimatePresence>
        {editing && editingConfig && (
          <motion.div key={editing} variants={slideUp} initial="initial" animate="enter" exit="exit">
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(() => { const { Icon } = CHANNEL_META[editing]; return <Icon className="h-4 w-4 text-muted-foreground" /> })()}
                  <h3 className="text-sm font-semibold text-foreground">{CHANNEL_META[editing].label} Retry Configuration</h3>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(null)} aria-label="Close editor">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="px-5 py-5 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">Enable retry</p>
                    <p className="text-xs text-muted-foreground">Automatically retry failed deliveries</p>
                  </div>
                  <Switch
                    checked={editingConfig.enabled}
                    onCheckedChange={v => updateConfig(editing, { enabled: v })}
                    aria-label="Enable retry"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor={`rc-attempts-${editing}`}>
                      Maximum attempts
                    </label>
                    <Input
                      id={`rc-attempts-${editing}`}
                      type="number"
                      value={editingConfig.maxAttempts}
                      onChange={e => updateConfig(editing, { maxAttempts: Math.max(1, +e.target.value) })}
                      className="h-8"
                      min={1}
                      max={10}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor={`rc-initial-${editing}`}>
                      Initial delay (seconds)
                    </label>
                    <Input
                      id={`rc-initial-${editing}`}
                      type="number"
                      value={editingConfig.initialDelay}
                      onChange={e => updateConfig(editing, { initialDelay: Math.max(1, +e.target.value) })}
                      className="h-8"
                      min={1}
                    />
                  </div>

                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor={`rc-action-${editing}`}>
                      Final action
                    </label>
                    <Select
                      value={editingConfig.finalAction}
                      onValueChange={v => updateConfig(editing, { finalAction: v as FinalAction })}
                    >
                      <SelectTrigger id={`rc-action-${editing}`} className="h-8 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FINAL_ACTION_OPTIONS.map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {FINAL_ACTION_OPTIONS.find(o => o.value === editingConfig.finalAction)?.desc}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
