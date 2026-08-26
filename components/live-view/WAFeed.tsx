'use client'

import { useEffect, useRef } from 'react'
import { LiveEvent } from '@/lib/types/live-view'
import { MessageCircle } from 'lucide-react'

interface WAFeedProps {
  events: LiveEvent[]
}

export function WAFeed({ events }: WAFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events.length])

  if (events.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 p-6"
        style={{ background: '#ECE5DD' }}>
        <MessageCircle className="h-8 w-8 text-[#075E54]/30" />
        <p className="text-xs text-gray-500 text-center">Waiting for WhatsApp messages...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 p-3 min-h-full" style={{ background: '#ECE5DD' }}>
      {events.map(ev => (
        <div key={ev.id} className="flex flex-col gap-0.5">
          <span className="text-[9px] text-gray-500 ml-1 font-medium">{ev.to}</span>
          <div className="bg-white rounded-lg rounded-tl-none px-2.5 py-1.5 max-w-[86%] shadow-sm">
            <p className="text-[11px] text-gray-900 leading-snug break-words">{ev.message}</p>
            <div className="flex items-center justify-end gap-1 mt-1">
              <span className="text-[9px] text-gray-400">
                {ev.timestamp
                  ? new Date(ev.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                  : '--:--'}
              </span>
              <span className={ev.status === 'sent' ? 'text-[#4FC3F7]' : 'text-gray-400'} style={{ fontSize: 9 }}>
                {ev.status === 'sent' ? '✓✓' : '✓'}
              </span>
            </div>
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
