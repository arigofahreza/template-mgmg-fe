'use client'

import { motion } from 'framer-motion'
import { Channel } from '@/lib/store/log-types'
import { cn } from '@/lib/utils'

const CHANNELS: { value: Channel; label: string }[] = [
  { value: 'sms', label: 'SMS' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
]

interface ChannelTabsProps {
  channel: Channel
  onChannelChange: (c: Channel) => void
}

export function ChannelTabs({ channel, onChannelChange }: ChannelTabsProps) {
  return (
    <div role="tablist" className="flex items-center gap-0 border-b border-border">
      {CHANNELS.map((tab) => {
        const isActive = tab.value === channel
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChannelChange(tab.value)}
            className={cn(
              'relative px-4 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer',
              isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
            {isActive && (
              <motion.div
                layoutId="channel-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
