import { Mail } from 'lucide-react'
import { LiveEvent } from '@/lib/types/live-view'
import { cn } from '@/lib/utils'

interface EmailInboxProps {
  events: LiveEvent[]
}

export function EmailInbox({ events }: EmailInboxProps) {
  const sorted = [...events].reverse()

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Mail className="h-10 w-10 text-muted-foreground/25" />
        <p className="text-sm text-muted-foreground">Waiting for email notifications...</p>
        <p className="text-xs text-muted-foreground/60">Emails sent via this platform will appear here in real time.</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-border">
      {sorted.map((ev, i) => {
        const initials = (ev.from_name || 'N').slice(0, 2).toUpperCase()
        const time = ev.timestamp
          ? new Date(ev.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          : '--:--'

        return (
          <div
            key={ev.id}
            className={cn(
              'flex items-start gap-3 px-4 py-3 transition-colors',
              i === 0 ? 'bg-primary/5 hover:bg-primary/8' : 'hover:bg-muted/40'
            )}
          >
            {/* Sender avatar */}
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[11px] font-semibold text-primary">{initials}</span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 mb-0.5">
                <span className="text-sm font-semibold text-foreground truncate">
                  {ev.from_name || 'System'}
                </span>
                <span className="text-[10px] text-muted-foreground flex-shrink-0">{time}</span>
              </div>
              <p className="text-xs font-medium text-foreground/80 truncate">
                {ev.subject || '(no subject)'}
              </p>
              <p className="text-[10px] text-muted-foreground/80 truncate">
                To: {ev.to}
              </p>
              <p className="text-xs text-muted-foreground/60 truncate mt-0.5 leading-relaxed">
                {ev.message}
              </p>
            </div>

            {/* Status pill */}
            <span className={cn(
              'text-[9px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0 mt-1 capitalize',
              ev.status === 'sent'
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            )}>
              {ev.status}
            </span>
          </div>
        )
      })}
    </div>
  )
}
