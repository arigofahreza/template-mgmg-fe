'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '@/lib/animations'
import {
  Channel, LogFilters, LogStatus, PeriodFilter, CommunicationLog, TimelinePoint,
} from '@/lib/store/log-types'
import { getLogsByChannel } from '@/lib/mock-data/communication-logs'

import { ChannelTabs } from './ChannelTabs'
import { LogQueryBar } from './LogQueryBar'
import { LogFilterBar } from './LogFilterBar'
import { EventTimeline } from './EventTimeline'
import { LogTable } from './LogTable'
import { LogPagination, PAGE_SIZE } from './LogPagination'
import { EmptyLogState } from './EmptyLogState'
import { LiveIndicator } from './LiveIndicator'

const DEFAULT_FILTERS: LogFilters = {
  query: '',
  period: 'last-1h',
  status: 'all',
  templateId: 'all',
  recipient: '',
  provider: '',
  subject: '',
}

function seededRand(seed: number, min: number, max: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return min + Math.floor((x - Math.floor(x)) * (max - min + 1))
}

function buildTimeline(logs: CommunicationLog[]): TimelinePoint[] {
  const buckets: Record<string, number> = {}
  logs.forEach((log) => {
    const d = new Date(log.timestamp)
    const h = d.getUTCHours()
    const m = Math.floor(d.getUTCMinutes() / 5) * 5
    const key = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
    buckets[key] = (buckets[key] ?? 0) + 1
  })

  const allKeys = Array.from({ length: 24 }, (_, i) => {
    const totalMin = 540 + i * 5
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
  })

  return allKeys.map((key, i) => {
    const [h, m] = key.split(':').map(Number)
    const period = h < 12 ? 'AM' : 'PM'
    const h12 = h % 12 || 12
    const dummy = seededRand(i + 1, 1, 12)
    return {
      label: key,
      fullLabel: `${h12}:${String(m).padStart(2,'0')} ${period}`,
      count: (buckets[key] ?? 0) + dummy,
    }
  })
}

function applyFilters(logs: CommunicationLog[], filters: LogFilters): CommunicationLog[] {
  return logs.filter((log) => {
    if (filters.status !== 'all' && log.status !== filters.status) return false
    if (filters.templateId !== 'all' && log.templateName !== filters.templateId) return false
    if (filters.recipient && !log.recipient.toLowerCase().includes(filters.recipient.toLowerCase())) return false
    if (filters.provider && !log.provider.toLowerCase().includes(filters.provider.toLowerCase())) return false
    if (filters.subject && log.subject && !log.subject.toLowerCase().includes(filters.subject.toLowerCase())) return false
    if (filters.query) {
      const q = filters.query.toLowerCase()
      const haystack = [log.recipient, log.templateName, log.message ?? '', log.subject ?? '', log.provider, log.status].join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

export function LogExplorer() {
  const [channel, setChannel] = useState<Channel>('sms')
  const [filters, setFilters] = useState<LogFilters>(DEFAULT_FILTERS)
  const [pendingQuery, setPendingQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [page, setPage] = useState(1)

  const rawLogs = useMemo(() => getLogsByChannel(channel), [channel])
  const filteredLogs = useMemo(() => applyFilters(rawLogs, filters), [rawLogs, filters])
  const timelinePoints = useMemo(() => buildTimeline(filteredLogs), [filteredLogs])
  const pagedLogs = useMemo(
    () => filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredLogs, page]
  )

  const handleChannelChange = useCallback((c: Channel) => {
    setIsLoading(true)
    setChannel(c)
    setFilters(DEFAULT_FILTERS)
    setPendingQuery('')
    setPage(1)
    setTimeout(() => setIsLoading(false), 400)
  }, [])

  const handleFiltersChange = useCallback((partial: Partial<LogFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }))
    setPage(1)
  }, [])

  const handleRunQuery = useCallback(() => {
    setIsLoading(true)
    setTimeout(() => {
      setFilters((prev) => ({ ...prev, query: pendingQuery }))
      setPage(1)
      setIsLoading(false)
    }, 500)
  }, [pendingQuery])

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPendingQuery('')
    setPage(1)
  }, [])

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true)
    setTimeout(() => setIsRefreshing(false), 800)
  }, [])

  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(handleManualRefresh, 10000)
    return () => clearInterval(interval)
  }, [autoRefresh, handleManualRefresh])

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="enter"
      className="space-y-4"
    >
      {/* Page header */}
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

      {/* Channel tabs */}
      <motion.div variants={staggerItem}>
        <ChannelTabs channel={channel} onChannelChange={handleChannelChange} />
      </motion.div>

      {/* Query bar */}
      <motion.div variants={staggerItem}>
        <LogQueryBar
          query={pendingQuery}
          onQueryChange={setPendingQuery}
          onRunQuery={handleRunQuery}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Filter bar */}
      <motion.div variants={staggerItem}>
        <LogFilterBar channel={channel} filters={filters} onFiltersChange={handleFiltersChange} />
      </motion.div>

      {/* Event count */}
      <motion.div variants={staggerItem} className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Displaying{' '}
          <span className="font-medium text-foreground tabular-nums">
            {filteredLogs.length.toLocaleString()}
          </span>{' '}
          events
        </p>
      </motion.div>

      {/* Timeline */}
      <motion.div variants={staggerItem}>
        <EventTimeline points={timelinePoints} isLoading={isLoading} />
      </motion.div>

      {/* Table or empty */}
      <motion.div variants={staggerItem}>
        {!isLoading && filteredLogs.length === 0 ? (
          <EmptyLogState onClearFilters={handleClearFilters} />
        ) : (
          <>
            <LogTable logs={pagedLogs} channel={channel} isLoading={isLoading} />
            <LogPagination total={filteredLogs.length} page={page} onPageChange={setPage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
