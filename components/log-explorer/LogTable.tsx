'use client'

import { motion } from 'framer-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { CommunicationLog, Channel } from '@/lib/store/log-types'
import { LogTableRow } from './LogTableRow'
import { LogStatusBadge } from './LogStatusBadge'
import { staggerContainer, staggerItem } from '@/lib/animations'

const COLUMN_HEADERS: Record<Channel, string[]> = {
  sms:       ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'MESSAGE', 'PROVIDER'],
  whatsapp:  ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'MESSAGE', 'PROVIDER'],
  email:     ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'SUBJECT', 'PROVIDER'],
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="py-3 pl-4 pr-2 w-8"><Skeleton className="h-3 w-3 rounded-sm" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3.5 w-16 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-32 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-28 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-24 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-40 rounded" /></td>
          <td className="py-3 px-3 pr-4"><Skeleton className="h-3 w-16 rounded" /></td>
        </tr>
      ))}
    </>
  )
}

function MobileCard({ log }: { log: CommunicationLog }) {
  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-lg p-3.5 space-y-2"
    >
      <div className="flex items-center justify-between">
        <LogStatusBadge status={log.status} />
        <span className="text-xs text-muted-foreground font-mono">
          {new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>
      <p className="text-xs font-medium text-foreground">{log.templateName}</p>
      <p className="text-xs text-muted-foreground font-mono">{log.recipient}</p>
      {(log.message || log.subject) && (
        <p className="text-xs text-muted-foreground line-clamp-2">{log.message ?? log.subject}</p>
      )}
      <p className="text-xs text-muted-foreground">{log.provider}</p>
    </motion.div>
  )
}

interface LogTableProps {
  logs: CommunicationLog[]
  channel: Channel
  isLoading: boolean
}

export function LogTable({ logs, channel, isLoading }: LogTableProps) {
  const headers = COLUMN_HEADERS[channel]

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className={`text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide ${i === 0 ? 'pl-4 w-8' : ''} ${i === headers.length - 1 ? 'pr-4' : ''}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows />
              ) : (
                logs.map((log) => (
                  <LogTableRow key={log.id} log={log} channel={channel} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      {!isLoading && (
        <motion.div
          className="md:hidden space-y-2"
          variants={staggerContainer}
          initial="initial"
          animate="enter"
        >
          {logs.map((log) => (
            <MobileCard key={log.id} log={log} />
          ))}
        </motion.div>
      )}
      {isLoading && (
        <div className="md:hidden space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-lg p-3.5 space-y-2">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-3 w-32 rounded" />
              <Skeleton className="h-3 w-40 rounded" />
            </div>
          ))}
        </div>
      )}
    </>
  )
}
