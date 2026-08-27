'use client'

import { useEffect, useRef } from 'react'
import { ArrowLeft, Phone, Video, MoreVertical, MessageCircle } from 'lucide-react'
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

export function WAFeed({ events }: { events: LiveEvent[] }) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events.length])

  const latest = events[events.length - 1]
  const senderName = latest?.sender ?? 'BNI_NOTIF'
  const initials = senderName.slice(0, 2).toUpperCase()

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* WhatsApp conversation header */}
      <div className="flex items-center gap-1.5 px-2 py-2 bg-[#075E54] flex-shrink-0">
        <button className="text-white/80 hover:text-white p-1 cursor-pointer transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="h-7 w-7 rounded-full bg-[#00BFA5] flex items-center justify-center flex-shrink-0">
          <span className="text-white text-[10px] font-bold">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-[12px] font-semibold leading-tight truncate">{senderName}</p>
          <p className="text-[#B2DFDB] text-[9px] leading-tight">online</p>
        </div>
        <button className="text-white/70 hover:text-white p-1 cursor-pointer transition-colors">
          <Video className="h-3.5 w-3.5" />
        </button>
        <button className="text-white/70 hover:text-white p-1 cursor-pointer transition-colors">
          <Phone className="h-3.5 w-3.5" />
        </button>
        <button className="text-white/70 hover:text-white p-1 cursor-pointer transition-colors">
          <MoreVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Chat area */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain p-3 flex flex-col gap-1.5"
        style={{ background: '#E5DDD5' }}
      >
        {events.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 min-h-[200px]">
            <MessageCircle className="h-8 w-8 text-[#075E54]/25" />
            <p className="text-[10px] text-gray-500 text-center leading-snug">
              Waiting for<br />WhatsApp messages...
            </p>
          </div>
        ) : (
          events.map(ev => {
            const body = ev.body ?? ev.message
            const time = formatTs(ev.timestamp)
            return (
              <div key={ev.id} className="flex justify-end">
                <div
                  className="max-w-[85%] px-2.5 py-1.5 shadow-sm"
                  style={{
                    background: '#DCF8C6',
                    borderRadius: '8px 8px 0 8px',
                  }}
                >
                  <p className="text-[11px] text-gray-900 leading-snug whitespace-pre-wrap break-words">
                    {body}
                  </p>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    <span className="text-[9px] text-gray-500">{time}</span>
                    {/* Double check — blue = delivered/read */}
                    <span
                      className="text-[10px] leading-none"
                      style={{ color: ev.status === 'sent' ? '#53BDEB' : '#9CA3AF' }}
                    >
                      ✓✓
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Decorative input bar */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[#F0F0F0] flex-shrink-0">
        <div className="flex-1 bg-white rounded-full px-3 py-1.5 text-[10px] text-gray-400 leading-none">
          Message
        </div>
        <div className="h-7 w-7 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </div>
      </div>
    </div>
  )
}
