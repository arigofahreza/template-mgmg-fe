'use client'

import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Server, BookOpen, Database, CheckCircle2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { staggerContainer, staggerItem, slideUp } from '@/lib/animations'
import { KafkaBroker, KafkaTopic } from '@/lib/store/kafka-types'
import { BrokerManagement } from './BrokerManagement'
import { TopicManagement } from './TopicManagement'
import { DatasetCatalog } from './DatasetCatalog'
import { fetchBrokers, fetchTopics, BrokerAPI, TopicAPI } from '@/lib/api/kafka'
import { fetchWorkers, type WorkerAPI } from '@/lib/api/workers'
import { Skeleton } from '@/components/ui/skeleton'

type Tab = 'brokers' | 'topics' | 'catalog'

// ── Adapters ──────────────────────────────────────────────────────────────────

function brokerApiToFE(b: BrokerAPI): KafkaBroker {
  return {
    id: b.id,
    name: b.name,
    clusterId: b.cluster_id,
    bootstrapServers: b.bootstrap_servers.split(',').map(s => s.trim()),
    securityProtocol: b.security_protocol,
    authentication: 'None',
    username: '',
    tlsEnabled: false,
    status: b.status === 'connected' ? 'connected' : b.status === 'error' ? 'error' : 'disconnected',
    workerCount: 0,
    topicCount: b.topic_count,
    subscriptionCount: 0,
    latencyMs: b.latency_ms,
    availableBrokers: b.status === 'connected' ? '1 / 1' : '0 / 1',
  }
}

function topicApiToFE(t: TopicAPI): KafkaTopic {
  return {
    id: t.name,
    name: t.name,
    brokerId: t.broker_id,
    partitions: t.partitions,
    replicationFactor: t.replication_factor,
    retention: 'N/A',
    cleanupPolicy: 'N/A',
    compression: 'N/A',
    maxMessageSize: 'N/A',
    status: t.status === 'active' ? 'active' : 'unavailable',
    subscriptionStatus: 'not-subscribed',
    workerIds: [],
    messageCount: '—',
    messageRate: 0,
    lastMessage: '—',
  }
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, sub }: {
  label: string
  value: string | number
  icon: React.ElementType
  sub?: string
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="text-2xl font-bold text-foreground tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  )
}

function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="flex items-center gap-2 mb-2">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-8 w-12 mb-1" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}

// ── Tabs config ───────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; sub: (b: KafkaBroker[], t: KafkaTopic[], ct: KafkaTopic | null) => string }[] = [
  {
    id: 'brokers',
    label: 'Broker Management',
    sub: (b) => `${b.filter(x => x.status === 'connected').length} connected`,
  },
  {
    id: 'topics',
    label: 'Topic Management',
    sub: (_, t) => `${t.length} topics`,
  },
  {
    id: 'catalog',
    label: 'Dataset Catalog',
    sub: (_, __, ct) => ct ? ct.name : 'Select a topic first',
  },
]

// ── Component ─────────────────────────────────────────────────────────────────

export function DataSource() {
  const [tab, setTab] = useState<Tab>('brokers')
  const [brokers, setBrokers] = useState<KafkaBroker[]>([])
  const [topics, setTopics] = useState<KafkaTopic[]>([])
  const [selectedBrokerId, setSelectedBrokerId] = useState<string>('')
  const [catalogTopic, setCatalogTopic] = useState<KafkaTopic | null>(null)
  const [isLoadingBrokers, setIsLoadingBrokers] = useState(true)
  const [isLoadingTopics, setIsLoadingTopics] = useState(false)
  const [workers, setWorkers] = useState<WorkerAPI[]>([])

  // Load brokers on mount
  const loadBrokers = useCallback(async () => {
    setIsLoadingBrokers(true)
    try {
      const data = await fetchBrokers()
      const converted = data.map(brokerApiToFE)
      setBrokers(converted)
      if (converted.length > 0 && !selectedBrokerId) {
        setSelectedBrokerId(converted[0].id)
      }
    } catch {
      // keep empty state; broker list shows no connected broker
    } finally {
      setIsLoadingBrokers(false)
    }
  }, [selectedBrokerId])

  useEffect(() => { loadBrokers() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchWorkers().then(setWorkers).catch(() => {/* silent — badges just won't show */})
  }, [])

  // Load topics when broker selection changes
  const loadTopics = useCallback(async (brokerId: string) => {
    if (!brokerId) return
    setIsLoadingTopics(true)
    try {
      const data = await fetchTopics(brokerId)
      setTopics(data.map(topicApiToFE))
    } catch {
      // keep previous topics
    } finally {
      setIsLoadingTopics(false)
    }
  }, [])

  useEffect(() => {
    if (selectedBrokerId) loadTopics(selectedBrokerId)
  }, [selectedBrokerId, loadTopics])

  // When broker status is updated from test-connection, refresh
  const handleBrokerStatusUpdate = useCallback((updatedBroker: KafkaBroker) => {
    setBrokers(prev => prev.map(b => b.id === updatedBroker.id ? updatedBroker : b))
  }, [])

  const handleViewInCatalog = useCallback((topic: KafkaTopic) => {
    setCatalogTopic(topic)
    setTab('catalog')
  }, [])

  const stats = useMemo(() => ({
    totalBrokers: brokers.length,
    activeBrokers: brokers.filter(b => b.status === 'connected').length,
    totalTopics: topics.length,
    activeTopics: topics.filter(t => t.status === 'active').length,
  }), [brokers, topics])

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="enter"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div variants={staggerItem}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Data Source</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage Kafka brokers, topics, subscriptions, and inspect incoming datasets.
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {isLoadingBrokers ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Registered Brokers" value={stats.totalBrokers} icon={Server} sub={`${stats.activeBrokers} active`} />
            <StatCard label="Active Brokers" value={stats.activeBrokers} icon={CheckCircle2} sub="connected" />
            <StatCard label="Available Topics" value={stats.totalTopics} icon={BookOpen} sub="across all brokers" />
            <StatCard label="Active Topics" value={stats.activeTopics} icon={Database} sub="healthy partitions" />
          </>
        )}
      </motion.div>

      {/* Primary tabs */}
      <motion.div variants={staggerItem} className="border-b border-border">
        <div role="tablist" aria-label="Data source sections" className="flex overflow-x-auto">
          {TABS.map(t => {
            const isActive = tab === t.id
            const isLocked = t.id === 'catalog' && catalogTopic === null
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  if (isLocked) {
                    toast.info('Select a topic from Topic Management first')
                    return
                  }
                  setTab(t.id)
                }}
                className={cn(
                  'flex flex-col items-start px-4 py-3 border-b-2 transition-colors whitespace-nowrap text-left flex-shrink-0',
                  isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                  isLocked && 'opacity-50 cursor-not-allowed hover:text-muted-foreground'
                )}
              >
                <span className={cn('text-sm flex items-center gap-1.5', isActive ? 'font-semibold' : 'font-medium')}>
                  {t.label}
                  {isLocked && <Lock className="h-3 w-3" />}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">{t.sub(brokers, topics, catalogTopic)}</span>
              </button>
            )
          })}
        </div>
      </motion.div>

      {/* Tab content */}
      <motion.div variants={staggerItem}>
        <AnimatePresence mode="wait">
          {tab === 'brokers' && (
            <motion.div key="brokers" variants={slideUp} initial="initial" animate="enter" exit="exit">
              <BrokerManagement
                brokers={brokers}
                onBrokersChange={setBrokers}
                onBrokerSelect={setSelectedBrokerId}
                selectedBrokerId={selectedBrokerId}
                isLoading={isLoadingBrokers}
                onStatusUpdate={handleBrokerStatusUpdate}
              />
            </motion.div>
          )}

          {tab === 'topics' && (
            <motion.div key="topics" variants={slideUp} initial="initial" animate="enter" exit="exit">
              <TopicManagement
                topics={topics}
                onTopicsChange={setTopics}
                isLoading={isLoadingTopics}
                onViewInCatalog={handleViewInCatalog}
                workers={workers}
              />
            </motion.div>
          )}

          {tab === 'catalog' && catalogTopic && (
            <motion.div key="catalog" variants={slideUp} initial="initial" animate="enter" exit="exit">
              <DatasetCatalog key={catalogTopic.name} topic={catalogTopic} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
