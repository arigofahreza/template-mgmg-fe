'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { CommunicationLog, Channel } from '@/lib/store/log-types'
import { LogStatusBadge } from './LogStatusBadge'
import { LogDetails } from './LogDetails'
import { truncate } from '@/lib/utils'

function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

interface LogTableRowProps {
  log: CommunicationLog
  channel: Channel
}

export function LogTableRow({ log, channel }: LogTableRowProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <tr
        className="border-b border-border hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded((prev) => !prev) } }}
      >
        {/* Expand toggle */}
        <td className="py-2.5 pl-4 pr-2 w-8">
          <motion.div
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={{ duration: 0.15 }}
            className="text-muted-foreground"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </motion.div>
        </td>

        {/* Status */}
        <td className="py-2.5 px-3 whitespace-nowrap">
          <LogStatusBadge status={log.status} />
        </td>

        {/* Timestamp */}
        <td className="py-2.5 px-3 text-xs text-muted-foreground font-mono whitespace-nowrap">
          {formatTimestamp(log.timestamp)}
        </td>

        {/* Recipient */}
        <td className="py-2.5 px-3 text-xs text-foreground font-mono whitespace-nowrap">
          {log.recipient.length > 24 ? log.recipient.slice(0, 24) + '…' : log.recipient}
        </td>

        {/* Template */}
        <td className="py-2.5 px-3 text-xs text-foreground">
          {log.templateName}
        </td>

        {/* Message / Subject */}
        <td className="py-2.5 px-3 text-xs text-muted-foreground max-w-[200px]">
          <span className="block truncate">
            {channel === 'email' ? (log.subject ?? '—') : (log.message ? truncate(log.message, 60) : '—')}
          </span>
        </td>

        {/* Provider */}
        <td className="py-2.5 px-3 pr-4 text-xs text-muted-foreground whitespace-nowrap">
          {log.provider}
        </td>
      </tr>

      <AnimatePresence>
        {expanded && (
          <motion.tr
            key={log.id + '-detail'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <td colSpan={7} className="p-0">
              <motion.div
                initial={{ height: 0, overflow: 'hidden' }}
                animate={{ height: 'auto', overflow: 'visible' }}
                exit={{ height: 0, overflow: 'hidden' }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <LogDetails log={log} />
              </motion.div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  )
}
