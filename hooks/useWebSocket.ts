'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { LiveEvent, LiveChannel, WsStatus } from '@/lib/types/live-view'
import { getAuthToken } from '@/lib/auth'

const RECONNECT_DELAY_MS = 3000

function getWsBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8123'
  return apiUrl.replace(/^http(s?)/, 'ws$1')
}

export function useWebSocket(
  channel: LiveChannel,
  onMessage: (event: LiveEvent) => void
): { status: WsStatus } {
  const [status, setStatus] = useState<WsStatus>('disconnected')
  const wsRef = useRef<WebSocket | null>(null)
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const unmountedRef = useRef(false)
  const onMessageRef = useRef(onMessage)
  // connectRef breaks the self-reference closure (react-hooks/immutability)
  const connectRef = useRef<((ch: LiveChannel) => void) | null>(null)

  // Keep onMessageRef in sync after every render (avoids ref-during-render lint error)
  useEffect(() => {
    onMessageRef.current = onMessage
  })

  const closeWs = useCallback(() => {
    if (retryRef.current) {
      clearTimeout(retryRef.current)
      retryRef.current = null
    }
    if (wsRef.current) {
      wsRef.current.onclose = null  // prevent auto-reconnect on explicit close
      wsRef.current.onerror = null
      wsRef.current.onmessage = null
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  const connect = useCallback((ch: LiveChannel) => {
    if (unmountedRef.current) return
    if (
      wsRef.current?.readyState === WebSocket.CONNECTING ||
      wsRef.current?.readyState === WebSocket.OPEN
    ) return

    const token = getAuthToken()
    if (!token) {
      retryRef.current = setTimeout(() => connectRef.current?.(ch), RECONNECT_DELAY_MS)
      return
    }

    setStatus('connecting')
    const ws = new WebSocket(
      `${getWsBaseUrl()}/api/v1/ws/live-view?channel=${ch}&token=${encodeURIComponent(token)}`
    )
    wsRef.current = ws

    ws.onopen = () => {
      if (!unmountedRef.current) setStatus('connected')
    }

    ws.onmessage = (ev: MessageEvent) => {
      if (unmountedRef.current) return
      try {
        const msg = JSON.parse(ev.data as string)
        if (msg.type === 'notification' && msg.data) {
          onMessageRef.current(msg.data as LiveEvent)
        }
      } catch { /* ignore malformed */ }
    }

    ws.onerror = () => {
      if (!unmountedRef.current) setStatus('error')
    }

    ws.onclose = () => {
      if (unmountedRef.current) return
      setStatus(s => (s === 'error' ? 'error' : 'disconnected'))
      retryRef.current = setTimeout(() => connectRef.current?.(ch), RECONNECT_DELAY_MS)
    }
  }, [])  // stable — channel as arg, connectRef for self-reference

  // Keep connectRef in sync with latest connect instance
  useEffect(() => {
    connectRef.current = connect
  })

  useEffect(() => {
    unmountedRef.current = false
    closeWs()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus('disconnected')
    connect(channel)

    return () => {
      unmountedRef.current = true
      closeWs()
    }
  }, [channel, connect, closeWs])

  return { status }
}
