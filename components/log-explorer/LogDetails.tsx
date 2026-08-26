'use client'

import { CommunicationLog } from '@/lib/store/log-types'
import { LogPayloadViewer } from './LogPayloadViewer'
import { LogStatusBadge } from './LogStatusBadge'

function DetailRow({ label, value }: { label: string; value?: string | number | null }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="flex items-start gap-3 py-0.5">
      <span className="text-xs text-muted-foreground w-32 flex-shrink-0">{label}</span>
      <span className="text-xs text-foreground font-mono break-all">{String(value)}</span>
    </div>
  )
}

function formatTs(ts?: string | null): string | undefined {
  if (!ts) return undefined
  return new Date(ts).toLocaleString('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

interface LogDetailsProps {
  log: CommunicationLog
}

export function LogDetails({ log }: LogDetailsProps) {
  const overview = (
    <>
      <DetailRow label="Log ID" value={log.id} />
      <DetailRow label="Event ID" value={log.event_id} />
      <DetailRow label="Template ID" value={log.template_id} />
      <DetailRow label="Channel" value={log.channel} />
      <DetailRow label="Recipient" value={log.recipient} />
      {log.subject && <DetailRow label="Subject" value={log.subject} />}
      <div className="flex items-start gap-3 py-0.5">
        <span className="text-xs text-muted-foreground w-32 flex-shrink-0">Status</span>
        <LogStatusBadge status={log.status} />
      </div>
      <DetailRow label="Retry Count" value={log.retry_count} />
      {log.error_message && <DetailRow label="Error Message" value={log.error_message} />}
      <DetailRow label="Created At" value={formatTs(log.created_at)} />
      <DetailRow label="Sent At" value={formatTs(log.sent_at)} />
      <DetailRow label="Updated At" value={formatTs(log.updated_at)} />
    </>
  )

  const payloadData = log.payload ?? undefined

  return (
    <div className="px-4 pb-4 pt-2 bg-muted/20 border-t border-border">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Event Details</p>
      <LogPayloadViewer overview={overview} request={payloadData} />
    </div>
  )
}
