'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Smartphone, Mail } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { ChannelConfig, DeliveryChannel } from '@/lib/store/delivery-types'
import { slideUp } from '@/lib/animations'

const CHANNEL_META: Record<DeliveryChannel, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  whatsapp: { label: 'WhatsApp', Icon: MessageCircle },
  sms: { label: 'SMS', Icon: Smartphone },
  email: { label: 'Email', Icon: Mail },
}

function CapabilityRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-border last:border-0">
      <div className="flex-1 min-w-0 pr-6">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  )
}

interface ChannelManagementProps {
  configs: ChannelConfig[]
  onChange: (configs: ChannelConfig[]) => void
}

export function ChannelManagement({ configs, onChange }: ChannelManagementProps) {
  const [activeChannel, setActiveChannel] = useState<DeliveryChannel>('whatsapp')

  const config = configs.find(c => c.channel === activeChannel)!

  const updateConfig = (partial: Partial<ChannelConfig>) => {
    onChange(configs.map(c => c.channel === activeChannel ? { ...c, ...partial } : c))
  }

  const toggleCapability = (key: string, value: boolean) => {
    updateConfig({
      capabilities: config.capabilities.map(cap =>
        cap.key === key ? { ...cap, enabled: value } : cap
      ),
    })
  }

  const { Icon, label } = CHANNEL_META[activeChannel]

  return (
    <div className="space-y-4">
      {/* Secondary channel tabs */}
      <div role="tablist" aria-label="Channel" className="flex gap-0 border-b border-border overflow-x-auto">
        {(['whatsapp', 'sms', 'email'] as DeliveryChannel[]).map(ch => {
          const meta = CHANNEL_META[ch]
          const isActive = activeChannel === ch
          return (
            <button
              key={ch}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveChannel(ch)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                isActive
                  ? 'border-primary text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <meta.Icon className="h-3.5 w-3.5" />
              {meta.label}
            </button>
          )
        })}
      </div>

      {/* Config panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeChannel}
          variants={slideUp}
          initial="initial"
          animate="enter"
          exit="exit"
          className="bg-card border border-border rounded-xl overflow-hidden"
        >
          {/* Panel header */}
          <div className="flex items-start justify-between px-5 py-4 border-b border-border">
            <div>
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">{label} Channel</h2>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Enable or disable message types for the {label} delivery channel.
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <div className={cn('h-2 w-2 rounded-full', config.enabled ? 'bg-green-500' : 'bg-muted-foreground')} />
                <span className={cn('text-xs font-medium', config.enabled ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground')}>
                  {config.enabled ? 'Active' : 'Inactive'}
                </span>
              </div>
              <Switch
                checked={config.enabled}
                onCheckedChange={v => updateConfig({ enabled: v })}
                aria-label="Enable channel"
              />
            </div>
          </div>

          {/* Capabilities */}
          <div className="px-5">
            {config.capabilities.map(cap => (
              <CapabilityRow
                key={cap.key}
                label={cap.label}
                description={cap.description}
                checked={cap.enabled}
                onCheckedChange={v => toggleCapability(cap.key, v)}
              />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
