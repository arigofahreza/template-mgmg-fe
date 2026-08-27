'use client'

import { useState, useEffect, useRef, Fragment } from 'react'
import { Mail, Send, ChevronDown, ChevronUp } from 'lucide-react'
import DOMPurify from 'dompurify'
import { LiveEvent } from '@/lib/types/live-view'
import { cn } from '@/lib/utils'

// ── HTML safety ───────────────────────────────────────────────────────────────

function sanitizeHtml(html: string): string {
  if (typeof window === 'undefined') return ''
  return DOMPurify.sanitize(html, {
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'meta', 'link'],
    FORBID_ATTR: [
      'onclick', 'onerror', 'onload', 'onmouseover', 'onmouseout',
      'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown',
      'onkeyup', 'onkeypress',
    ],
    ADD_ATTR: ['target'],
    ALLOW_DATA_ATTR: false,
  })
}

function isHtmlContent(body: string): boolean {
  return /<[a-zA-Z][^>]*>/.test(body.trim())
}

function formatTimestamp(ts: string | undefined): string {
  if (!ts) return ''
  // Handle "2026-04-20 09:15:48.000" (space instead of T) and ISO formats
  const d = new Date(ts.replace(' ', 'T'))
  if (isNaN(d.getTime())) return ts
  const today = new Date()
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  if (sameDay) {
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ── Email body renderer ───────────────────────────────────────────────────────

const EMAIL_IFRAME_CSS = `
  body {
    margin: 0; padding: 16px;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 14px; line-height: 1.5; color: #333; background: #fff;
  }
  img { max-width: 100% !important; height: auto !important; }
  table { max-width: 100% !important; border-collapse: collapse; }
  * { box-sizing: border-box; }
  a { color: #0066cc; }
  p { margin: 0 0 8px; }
  pre { white-space: pre-wrap; word-break: break-word; }
`

function EmailRenderer({ body }: { body: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [srcDoc, setSrcDoc] = useState<string>('')
  const isHtml = isHtmlContent(body)

  // Sanitize runs client-only (DOMPurify needs window)
  useEffect(() => {
    if (!body || !isHtml) return
    const clean = sanitizeHtml(body)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSrcDoc(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${EMAIL_IFRAME_CSS}</style></head><body>${clean}</body></html>`
    )
  }, [body, isHtml])

  const handleLoad = () => {
    const iframe = iframeRef.current
    if (!iframe?.contentDocument) return
    const h = iframe.contentDocument.documentElement.scrollHeight
    iframe.style.height = Math.max(400, h + 32) + 'px'
  }

  if (!body) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-muted-foreground">(no body)</p>
      </div>
    )
  }

  if (!isHtml) {
    return (
      <pre className="whitespace-pre-wrap break-words text-sm text-foreground p-6 font-sans leading-relaxed">
        {body}
      </pre>
    )
  }

  return (
    <iframe
      ref={iframeRef}
      srcDoc={srcDoc}
      sandbox="allow-same-origin allow-popups"
      className="w-full border-0 block"
      style={{ minHeight: 400 }}
      title="Email content"
      onLoad={handleLoad}
    />
  )
}

// ── Sent list item ────────────────────────────────────────────────────────────

function ListItem({
  event,
  isSelected,
  isNewest,
  onClick,
}: {
  event: LiveEvent
  isSelected: boolean
  isNewest: boolean
  onClick: () => void
}) {
  const sender = event.sender ?? event.from_name ?? 'System'
  const receiver = event.receiver ?? event.to ?? ''
  const initials = sender.slice(0, 2).toUpperCase()
  const time = formatTimestamp(event.timestamp)

  // Strip HTML for sidebar preview
  const bodyPreview = event.body
    ? event.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70)
    : (event.message ?? '').slice(0, 70)

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left flex items-start gap-3 px-4 py-3 transition-colors border-b border-border last:border-0',
        isSelected ? 'bg-primary/5' : 'hover:bg-muted/40'
      )}
    >
      {/* Sender avatar */}
      <div className={cn(
        'h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
        isNewest ? 'bg-primary/20' : 'bg-primary/10'
      )}>
        <span className="text-[11px] font-semibold text-primary">{initials}</span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <span className={cn('text-sm truncate', isNewest ? 'font-bold text-foreground' : 'font-semibold text-foreground')}>
            {sender}
          </span>
          <span className="text-[10px] text-muted-foreground flex-shrink-0">{time}</span>
        </div>
        <p className="text-[10px] text-muted-foreground truncate mb-0.5">
          To: {receiver}
        </p>
        <p className={cn('text-xs truncate', isNewest ? 'font-semibold text-foreground/90' : 'font-medium text-foreground/80')}>
          {event.subject || '(no subject)'}
        </p>
        {bodyPreview && (
          <p className="text-[10px] text-muted-foreground/60 truncate mt-0.5">{bodyPreview}</p>
        )}
      </div>

      <span className={cn(
        'text-[9px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0 self-center capitalize',
        event.status === 'sent'
          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
          : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
      )}>
        {event.status}
      </span>
    </button>
  )
}

// ── Detail header ─────────────────────────────────────────────────────────────

function DetailHeader({ event }: { event: LiveEvent }) {
  const sender   = event.sender   ?? event.from_name ?? 'System'
  const receiver = event.receiver ?? event.to        ?? ''

  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'From',        value: sender },
    { label: 'To',          value: receiver },
    ...(event.event_id    ? [{ label: 'Event ID',    value: event.event_id,    mono: true }] : []),
    ...(event.template_id ? [{ label: 'Template ID', value: event.template_id, mono: true }] : []),
  ]

  return (
    <div className="px-6 py-4 border-b border-border space-y-3 flex-shrink-0">
      <div className="grid gap-y-1" style={{ gridTemplateColumns: '100px 1fr' }}>
        {rows.map(r => (
          <Fragment key={r.label}>
            <span className="text-xs text-muted-foreground pt-0.5 self-start">{r.label}</span>
            <span className={cn('text-sm text-foreground break-all', r.mono && 'font-mono text-xs')}>
              {r.value}
            </span>
          </Fragment>
        ))}
      </div>
      <div className="pt-1 border-t border-border/50">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Subject</p>
        <p className="text-base font-semibold text-foreground leading-snug">
          {event.subject || '(no subject)'}
        </p>
      </div>
    </div>
  )
}

// ── Payload section (collapsible) ─────────────────────────────────────────────

function PayloadSection({ payload }: { payload: Record<string, unknown> | undefined }) {
  const [open, setOpen] = useState(false)
  if (!payload) return null
  const entries = Object.entries(payload)
  if (entries.length === 0) return null

  return (
    <div className="border-t border-border flex-shrink-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-3 text-xs text-muted-foreground hover:bg-muted/30 transition-colors"
      >
        <span className="font-semibold uppercase tracking-wider">Event Payload</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <div className="px-6 pb-4">
          <div className="rounded-lg border border-border overflow-hidden text-xs">
            {entries.map(([k, v], i) => (
              <div
                key={k}
                className={cn(
                  'grid gap-3 px-3 py-1.5',
                  i % 2 === 0 ? 'bg-muted/20' : 'bg-transparent'
                )}
                style={{ gridTemplateColumns: '160px 1fr' }}
              >
                <span className="font-mono text-muted-foreground font-medium">{k}</span>
                <span className="font-mono text-foreground break-all">{String(v ?? '')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function EmailInbox({ events }: { events: LiveEvent[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Auto-select newest on every new arrival
  useEffect(() => {
    if (events.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(events[events.length - 1].id)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.length])

  const sorted   = [...events].reverse()   // newest first in sidebar
  const selected = events.find(e => e.id === selectedId) ?? null
  const newestId = events[events.length - 1]?.id ?? null

  if (events.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            Sent
          </h2>
          <span className="text-xs text-muted-foreground">0 messages</span>
        </div>
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Mail className="h-10 w-10 text-muted-foreground/25" />
          <p className="text-sm text-muted-foreground">Waiting for email broadcast...</p>
          <p className="text-xs text-muted-foreground/60">Sent emails will appear here in real time.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex">
      {/* LEFT — sent list, capped height so only list scrolls, not the page */}
      <div className="w-72 flex-shrink-0 border-r border-border flex flex-col">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            Sent
          </h2>
          <span className="text-xs text-muted-foreground">
            {events.length} message{events.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-y-auto" style={{ maxHeight: '95vh' }}>
          {sorted.map(ev => (
            <ListItem
              key={ev.id}
              event={ev}
              isSelected={ev.id === selectedId}
              isNewest={ev.id === newestId}
              onClick={() => setSelectedId(ev.id)}
            />
          ))}
        </div>
      </div>

      {/* RIGHT — natural height, grows to fit email content */}
      <div className="flex-1 min-w-0">
        {selected ? (
          <>
            <DetailHeader event={selected} />
            {/* key forces remount on selection change so useEffect re-sanitizes */}
            <EmailRenderer key={selected.id} body={selected.body ?? selected.message ?? ''} />
            <PayloadSection payload={selected.payload} />
          </>
        ) : (
          <div className="flex items-center justify-center py-16">
            <p className="text-sm text-muted-foreground">Select an email to view</p>
          </div>
        )}
      </div>
    </div>
  )
}
