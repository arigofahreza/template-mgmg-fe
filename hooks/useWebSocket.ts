'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { WsMessage, LiveEvent, LiveChannel, WsStatus } from '@/lib/types/live-view'
import { getAuthToken } from '@/lib/auth'

const MAX_MESSAGES = 200
const RECONNECT_DELAY_MS = 3000

function getWsBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'
  return apiUrl.replace(/^http(s?)/, 'ws$1')
}

const EMPTY_MESSAGES: Record<LiveChannel, LiveEvent[]> = { email: [], wa: [], sms: [] }

export function useWebSocket(): {
  messages: Record<LiveChannel, LiveEvent[]>
  status: WsStatus
  clear: (channel?: LiveChannel) => void
} {
  const [messages, setMessages] = useState<Record<LiveChannel, LiveEvent[]>>(() => ({ email: [], wa: [], sms: [] }))
  const [status, setStatus] = useState<WsStatus>('disconnected')
  const wsRef = useRef<WebSocket | null>(null)
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const unmountedRef = useRef(false)

  const connect = useCallback(() => {
    if (unmountedRef.current) return
    if (wsRef.current?.readyState === WebSocket.CONNECTING || wsRef.current?.readyState === WebSocket.OPEN) return
    const token = getAuthToken()
    if (!token) {
      retryRef.current = setTimeout(connect, RECONNECT_DELAY_MS)
      return
    }

    setStatus('connecting')
    const ws = new WebSocket(`${getWsBaseUrl()}/api/v1/ws/live-view?token=${token}`)
    wsRef.current = ws

    ws.onopen = () => {
      if (!unmountedRef.current) setStatus('connected')
    }

    ws.onmessage = (ev: MessageEvent) => {
      if (unmountedRef.current) return
      try {
        const msg: WsMessage = JSON.parse(ev.data as string)
        if (msg.type === 'notification' && msg.data) {
          const event = msg.data
          setMessages(prev => {
            const updated = [...prev[event.channel], event].slice(-MAX_MESSAGES)
            return { ...prev, [event.channel]: updated }
          })
        }
      } catch { /* ignore malformed */ }
    }

    ws.onerror = () => {
      if (!unmountedRef.current) setStatus('error')
    }

    ws.onclose = () => {
      if (unmountedRef.current) return
      setStatus(s => s === 'error' ? 'error' : 'disconnected')
      retryRef.current = setTimeout(connect, RECONNECT_DELAY_MS)
    }
  }, [])

  useEffect(() => {
    unmountedRef.current = false
    connect()
    return () => {
      unmountedRef.current = true
      if (retryRef.current) clearTimeout(retryRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [connect])

  const clear = useCallback((channel?: LiveChannel) => {
    if (channel) {
      setMessages(prev => ({ ...prev, [channel]: [] }))
    } else {
      setMessages({ email: [], wa: [], sms: [] })
    }
  }, [])

  return { messages, status, clear }
}
