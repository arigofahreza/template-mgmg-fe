'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { Channel, LogFilters, PeriodFilter, TimelinePoint, CommunicationLog, LogsPage } from '@/lib/store/log-types'
import { fetchLogs } from '@/lib/api/logs'

import { ChannelTabs } from './ChannelTabs'
import { LogQueryBar } from './LogQueryBar'
import { LogFilterBar } from './LogFilterBar'
import { EventTimeline } from './EventTimeline'
import { LogTable } from './LogTable'
import { LogPagination, PAGE_SIZE } from './LogPagination'
import { EmptyLogState } from './EmptyLogState'
import { LiveIndicator } from './LiveIndicator'

const DEFAULT_FILTERS: LogFilters = {
  search: '',
  period: 'last-1h',
  status: 'all',
  recipient: '',
}

interface SlotConfig {
  slotMs: number
  count: number
  label: (d: Date) => string
}

const SLOT_CONFIG: Record<PeriodFilter, SlotConfig> = {
  'last-15m': {
    slotMs: 60 * 1000,
    count: 15,
    label: d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
  },
  'last-1h': {
    slotMs: 5 * 60 * 1000,
    count: 12,
    label: d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
  },
  'last-6h': {
    slotMs: 30 * 60 * 1000,
    count: 12,
    label: d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
  },
  'last-24h': {
    slotMs: 60 * 60 * 1000,
    count: 24,
    label: d => `${String(d.getHours()).padStart(2, '0')}:00`,
  },
  'last-7d': {
    slotMs: 24 * 60 * 60 * 1000,
    count: 7,
    label: d => d.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit' }),
  },
}

function buildTimeline(logs: CommunicationLog[], period: PeriodFilter): TimelinePoint[] {
  const { slotMs, count, label } = SLOT_CONFIG[period]
  const now = Date.now()
  const start = now - slotMs * count

  const slots = Array.from({ length: count }, (_, i) => ({
    label: label(new Date(start + i * slotMs)),
    fullLabel: label(new Date(start + i * slotMs)),
    count: 0,
  }))

  logs.forEach(log => {
    const ts = new Date(log.created_at).getTime()
    const idx = Math.floor((ts - start) / slotMs)
    if (idx >= 0 && idx < count) slots[idx].count++
  })

  return slots
}

export function LogExplorer() {
  const [channel, setChannel] = useState<Channel>('sms')
  const [filters, setFilters] = useState<LogFilters>(DEFAULT_FILTERS)
  const [pendingSearch, setPendingSearch] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [page, setPage] = useState(1)
  const [logsPage, setLogsPage] = useState<LogsPage>({ data: [], total: 0, page: 1, page_size: PAGE_SIZE })
  const [error, setError] = useState<string | null>(null)

  const loadLogs = useCallback(async (ch: Channel, f: LogFilters, pg: number, refreshing = false) => {
    if (refreshing) setIsRefreshing(true)
    else setIsLoading(true)
    setError(null)
    try {
      const result = await fetchLogs({
        channel: ch,
        status: f.status,
        search: f.search || f.recipient || undefined,
        period: f.period,
        page: pg,
        page_size: PAGE_SIZE,
      })
      setLogsPage(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load logs')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadLogs(channel, filters, page)
  }, [channel, filters, page, loadLogs])

  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(() => loadLogs(channel, filters, page, true), 10000)
    return () => clearInterval(interval)
  }, [autoRefresh, channel, filters, page, loadLogs])

  const timelinePoints = useMemo(
    () => buildTimeline(logsPage.data, filters.period),
    [logsPage.data, filters.period]
  )

  const handleChannelChange = useCallback((c: Channel) => {
    setChannel(c)
    setFilters(DEFAULT_FILTERS)
    setPendingSearch('')
    setPage(1)
  }, [])

  const handleFiltersChange = useCallback((partial: Partial<LogFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }))
    setPage(1)
  }, [])

  const handleRunQuery = useCallback(() => {
    setFilters((prev) => ({ ...prev, search: pendingSearch }))
    setPage(1)
  }, [pendingSearch])

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPendingSearch('')
    setPage(1)
  }, [])

  const handleManualRefresh = useCallback(() => {
    loadLogs(channel, filters, page, true)
  }, [loadLogs, channel, filters, page])

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-4">
      <motion.div variants={staggerItem} className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Log Explorer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor and inspect communication activity across SMS, WhatsApp, and Email.
          </p>
        </div>
        <LiveIndicator
          isLive={autoRefresh}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
          onManualRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
        />
      </motion.div>

      <motion.div variants={staggerItem}>
        <ChannelTabs channel={channel} onChannelChange={handleChannelChange} />
      </motion.div>

      <motion.div variants={staggerItem}>
        <LogQueryBar
          query={pendingSearch}
          onQueryChange={setPendingSearch}
          onRunQuery={handleRunQuery}
          isLoading={isLoading}
        />
      </motion.div>

      <motion.div variants={staggerItem}>
        <LogFilterBar filters={filters} onFiltersChange={handleFiltersChange} />
      </motion.div>

      <motion.div variants={staggerItem} className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Displaying{' '}
          <span className="font-medium text-foreground tabular-nums">{logsPage.total.toLocaleString()}</span>{' '}
          events
        </p>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </motion.div>

      <motion.div variants={staggerItem}>
        <EventTimeline points={timelinePoints} isLoading={isLoading} />
      </motion.div>

      <motion.div variants={staggerItem}>
        {!isLoading && logsPage.data.length === 0 ? (
          <EmptyLogState onClearFilters={handleClearFilters} />
        ) : (
          <>
            <LogTable logs={logsPage.data} isLoading={isLoading} />
            <LogPagination total={logsPage.total} page={page} onPageChange={setPage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
