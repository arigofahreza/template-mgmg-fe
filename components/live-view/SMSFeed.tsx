'use client'

import { useEffect, useRef } from 'react'
import { LiveEvent } from '@/lib/types/live-view'
import { Smartphone } from 'lucide-react'

interface SMSFeedProps {
  events: LiveEvent[]
}

export function SMSFeed({ events }: SMSFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events.length])

  if (events.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 p-6 bg-gray-50 dark:bg-zinc-800">
        <Smartphone className="h-8 w-8 text-gray-400/40" />
        <p className="text-xs text-gray-500 text-center">Waiting for SMS messages...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 p-3 min-h-full bg-gray-50 dark:bg-zinc-800">
      {events.map(ev => (
        <div key={ev.id} className="flex flex-col gap-0.5">
          <span className="text-[9px] text-gray-500 font-medium">{ev.to}</span>
          <div className="bg-gray-200 dark:bg-zinc-600 rounded-2xl rounded-tl-sm px-2.5 py-1.5 max-w-[86%]">
            <p className="text-[11px] text-gray-900 dark:text-white leading-snug break-words">{ev.message}</p>
            <p className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
              {ev.timestamp
                ? new Date(ev.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                : '--:--'}
            </p>
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
