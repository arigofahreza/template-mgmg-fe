'use client'

import { useEffect, useRef } from 'react'
import { ArrowLeft, Phone, Smartphone } from 'lucide-react'
import { LiveEvent } from '@/lib/types/live-view'

function formatTs(ts: string | undefined): string {
  if (!ts) return ''
  const d = new Date(ts.replace(' ', 'T'))
  if (isNaN(d.getTime())) return ts
  const today = new Date()
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  if (sameDay) return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

export function SMSFeed({ events }: { events: LiveEvent[] }) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events.length])

  const latest = events[events.length - 1]
  const senderName = latest?.sender ?? 'BNI_NOTIF'
  const receiverNum = latest?.receiver ?? latest?.to ?? ''

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* SMS / Messages conversation header */}
      <div className="flex items-center gap-1.5 px-2 py-2 bg-[#F2F2F7] dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 flex-shrink-0">
        <button className="text-[#007AFF] hover:text-[#0056CC] p-1 cursor-pointer transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0 text-center">
          <p className="text-gray-900 dark:text-white text-[12px] font-semibold leading-tight truncate">
            {senderName}
          </p>
          {receiverNum && (
            <p className="text-gray-500 dark:text-gray-400 text-[9px] leading-tight truncate">
              {receiverNum}
            </p>
          )}
        </div>
        <button className="text-[#007AFF] hover:text-[#0056CC] p-1 cursor-pointer transition-colors">
          <Phone className="h-4 w-4" />
        </button>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-3 flex flex-col gap-2 bg-white dark:bg-zinc-900">
        {events.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 min-h-[200px]">
            <Smartphone className="h-8 w-8 text-gray-400/30" />
            <p className="text-[10px] text-gray-500 text-center leading-snug">
              Waiting for<br />SMS messages...
            </p>
          </div>
        ) : (
          events.map(ev => {
            const body = ev.body ?? ev.message
            const time = formatTs(ev.timestamp)
            return (
              <div key={ev.id} className="flex flex-col items-end gap-0.5">
                <div
                  className="max-w-[85%] px-3 py-2"
                  style={{
                    background: '#007AFF',
                    borderRadius: '18px 18px 4px 18px',
                  }}
                >
                  <p className="text-[11px] text-white leading-snug whitespace-pre-wrap break-words">
                    {body}
                  </p>
                </div>
                <div className="flex items-center gap-1 pr-1">
                  {time && <span className="text-[9px] text-gray-400">{time}</span>}
                  {ev.status === 'sent' && (
                    <span className="text-[9px] text-gray-400">· Delivered</span>
                  )}
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Decorative input bar */}
      <div className="flex items-center gap-2 px-2 py-1.5 bg-[#F2F2F7] dark:bg-zinc-800 border-t border-gray-200 dark:border-zinc-700 flex-shrink-0">
        <div className="flex-1 bg-white dark:bg-zinc-700 rounded-full px-3 py-1.5 border border-gray-300 dark:border-zinc-600 text-[10px] text-gray-400 leading-none">
          Text Message
        </div>
        <div className="h-7 w-7 rounded-full bg-[#007AFF] flex items-center justify-center flex-shrink-0">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </div>
      </div>
    </div>
  )
}
