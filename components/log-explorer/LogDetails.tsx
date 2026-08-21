'use client'

import { CommunicationLog } from '@/lib/store/log-types'
import { LogPayloadViewer } from './LogPayloadViewer'
import { LogStatusBadge } from './LogStatusBadge'

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-0.5">
      <span className="text-xs text-muted-foreground w-28 flex-shrink-0">{label}</span>
      <span className="text-xs text-foreground font-mono break-all">{value}</span>
    </div>
  )
}

function formatTs(ts?: string): string | undefined {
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
      <DetailRow label="Message ID" value={log.id} />
      <DetailRow label="Template ID" value={log.templateId} />
      <DetailRow label="Template Name" value={log.templateName} />
      <DetailRow label="Recipient" value={log.recipient} />
      {log.subject && <DetailRow label="Subject" value={log.subject} />}
      {log.message && <DetailRow label="Message" value={log.message} />}
      <DetailRow label="Provider" value={log.provider} />
      {log.sender && <DetailRow label="Sender ID" value={log.sender} />}
      <div className="flex items-start gap-3 py-0.5">
        <span className="text-xs text-muted-foreground w-28 flex-shrink-0">Status</span>
        <LogStatusBadge status={log.status} />
      </div>
      <DetailRow label="Created At" value={formatTs(log.timestamp)} />
      <DetailRow label="Sent At" value={formatTs(log.sentAt)} />
      <DetailRow label="Delivered At" value={formatTs(log.deliveredAt)} />
      {log.readAt && <DetailRow label="Read At" value={formatTs(log.readAt)} />}
      {log.openedAt && <DetailRow label="Opened At" value={formatTs(log.openedAt)} />}
      {log.clickedAt && <DetailRow label="Clicked At" value={formatTs(log.clickedAt)} />}
      {log.errorCode && <DetailRow label="Error Code" value={log.errorCode} />}
      {log.errorMessage && <DetailRow label="Error Message" value={log.errorMessage} />}
    </>
  )

  return (
    <div className="px-4 pb-4 pt-2 bg-muted/20 border-t border-border">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Event Details</p>
      <LogPayloadViewer overview={overview} request={log.request} response={log.response} />
    </div>
  )
}
