'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Edit2, Zap, Wifi, WifiOff, AlertCircle, Loader2, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { slideUp } from '@/lib/animations'
import { KafkaBroker, BrokerStatus } from '@/lib/store/kafka-types'
import { BrokerForm } from './BrokerForm'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchBrokers } from '@/lib/api/kafka'

interface Props {
  brokers: KafkaBroker[]
  onBrokersChange: (brokers: KafkaBroker[]) => void
  onBrokerSelect?: (id: string) => void
  selectedBrokerId?: string
  isLoading?: boolean
  onStatusUpdate?: (broker: KafkaBroker) => void
}

function StatusDot({ status }: { status: BrokerStatus }) {
  const colors: Record<BrokerStatus, string> = {
    connected: 'bg-green-500',
    connecting: 'bg-amber-400',
    disconnected: 'bg-muted-foreground',
    error: 'bg-destructive',
  }
  return (
    <span className="relative flex h-2 w-2 flex-shrink-0">
      {status === 'connected' && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
      )}
      <span className={cn('relative inline-flex h-2 w-2 rounded-full', colors[status])} />
    </span>
  )
}

function StatusLabel({ status }: { status: BrokerStatus }) {
  const labels: Record<BrokerStatus, string> = {
    connected: 'Connected',
    connecting: 'Connecting',
    disconnected: 'Disconnected',
    error: 'Error',
  }
  const colors: Record<BrokerStatus, string> = {
    connected: 'text-green-600 dark:text-green-400',
    connecting: 'text-amber-600 dark:text-amber-400',
    disconnected: 'text-muted-foreground',
    error: 'text-destructive',
  }
  return (
    <span className={cn('flex items-center gap-1.5 text-xs font-medium', colors[status])}>
      <StatusDot status={status} />
      {labels[status]}
    </span>
  )
}

function InfoRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground flex-shrink-0 w-36">{label}</span>
      <span className={cn('text-xs text-foreground text-right', mono && 'font-mono')}>{value}</span>
    </div>
  )
}

function BrokerListItem({ broker, isSelected, onClick }: { broker: KafkaBroker; isSelected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-3 rounded-md border transition-all duration-150 group',
        isSelected
          ? 'border-primary/40 bg-primary/5 shadow-sm'
          : 'border-transparent hover:border-border hover:bg-muted/40'
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className={cn('text-sm font-medium truncate', isSelected ? 'text-foreground' : 'text-foreground')}>
          {broker.name}
        </span>
        <StatusDot status={broker.status} />
      </div>
      <div className="text-xs text-muted-foreground font-mono truncate mb-2">{broker.clusterId}</div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <BookOpen className="h-3 w-3" />
          {broker.topicCount} topics
        </span>
      </div>
    </button>
  )
}

function BrokerDetailPanel({
  broker,
  onEdit,
  onTestConnection,
  onStatusUpdate,
}: {
  broker: KafkaBroker
  onEdit: () => void
  onTestConnection: () => void
  onStatusUpdate?: (broker: KafkaBroker) => void
}) {
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'fail' | null>(null)

  const runTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const fresh = await fetchBrokers()
      const updated = fresh.find(b => b.id === broker.id)
      if (updated) {
        // Adapt BrokerAPI back to KafkaBroker for status update
        const feUpdated: KafkaBroker = {
          ...broker,
          status: updated.status === 'connected' ? 'connected' : updated.status === 'error' ? 'error' : 'disconnected',
          latencyMs: updated.latency_ms,
          topicCount: updated.topic_count,
          clusterId: updated.cluster_id,
          availableBrokers: updated.status === 'connected' ? '1 / 1' : '0 / 1',
        }
        onStatusUpdate?.(feUpdated)
        const ok = updated.status === 'connected'
        setTestResult(ok ? 'success' : 'fail')
        if (ok) toast.success(`Connected — latency ${updated.latency_ms}ms, ${updated.topic_count} topics`)
        else toast.error('Connection failed — broker unreachable')
      } else {
        setTestResult('fail')
        toast.error('Broker not found in response')
      }
    } catch {
      setTestResult('fail')
      toast.error('Connection test failed')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-5 border-b border-border">
        <div>
          <h3 className="text-base font-semibold text-foreground">{broker.name}</h3>
          <StatusLabel status={broker.status} />
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Edit2 className="h-3.5 w-3.5 mr-1.5" />Edit
          </Button>
          <Button variant="outline" size="sm" onClick={runTest} disabled={testing}>
            {testing ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 mr-1.5" />}
            Test Connection
          </Button>
        </div>
      </div>

      {/* Test result banner */}
      <AnimatePresence>
        {testResult && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={cn(
              'px-5 py-2.5 text-xs font-medium border-b',
              testResult === 'success'
                ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900'
                : 'bg-red-50 dark:bg-red-950/30 text-destructive border-red-200 dark:border-red-900'
            )}
          >
            {testResult === 'success'
              ? `✓ Connection successful — ${broker.availableBrokers} brokers available`
              : '✕ Connection failed — check bootstrap servers and credentials'}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-5 space-y-6 flex-1">
        {/* Connection Info */}
        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Connection Information</h4>
          <div className="rounded-lg border border-border bg-card">
            <InfoRow label="Cluster Name" value={broker.name} />
            <InfoRow label="Cluster ID" value={broker.clusterId} mono />
            <InfoRow label="Protocol" value={broker.securityProtocol} mono />
            <InfoRow
              label="Bootstrap Servers"
              value={
                <div className="space-y-0.5 text-right">
                  {broker.bootstrapServers.map(s => (
                    <div key={s} className="font-mono text-xs">{s}</div>
                  ))}
                </div>
              }
            />
          </div>
        </section>

        {/* Security */}
        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Security</h4>
          <div className="rounded-lg border border-border bg-card">
            <InfoRow label="Protocol" value={broker.securityProtocol} mono />
            <InfoRow label="Authentication" value={broker.authentication} />
            {broker.username && <InfoRow label="Username" value={broker.username} mono />}
            {broker.username && <InfoRow label="Password" value="••••••••••••" mono />}
            <InfoRow
              label="TLS"
              value={
                broker.tlsEnabled
                  ? <span className="text-green-600 dark:text-green-400">Enabled</span>
                  : <span className="text-muted-foreground">Disabled</span>
              }
            />
          </div>
        </section>

        {/* Health */}
        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Broker Health</h4>
          <div className="rounded-lg border border-border bg-card">
            <InfoRow
              label="Connection"
              value={
                broker.status === 'connected'
                  ? <span className="flex items-center gap-1.5 justify-end text-green-600 dark:text-green-400"><Wifi className="h-3.5 w-3.5" />Healthy</span>
                  : broker.status === 'error'
                    ? <span className="flex items-center gap-1.5 justify-end text-destructive"><AlertCircle className="h-3.5 w-3.5" />Error</span>
                    : <span className="flex items-center gap-1.5 justify-end text-muted-foreground"><WifiOff className="h-3.5 w-3.5" />Offline</span>
              }
            />
            {broker.latencyMs > 0 && (
              <InfoRow label="Latency" value={<span className="font-mono">{broker.latencyMs} ms</span>} />
            )}
            <InfoRow label="Available Brokers" value={<span className="font-mono">{broker.availableBrokers}</span>} />
            <InfoRow label="Topics" value={broker.topicCount} />
            <InfoRow label="Subscriptions" value={broker.subscriptionCount} />
          </div>
        </section>

      </div>
    </div>
  )
}

function BrokerListSkeleton() {
  return (
    <div className="p-2 space-y-1">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="px-3 py-3 rounded-md border border-transparent space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-2 w-2 rounded-full" />
          </div>
          <Skeleton className="h-3 w-40" />
          <div className="flex gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  )
}

function BrokerDetailSkeleton() {
  return (
    <div className="p-5 space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-16 rounded-md" />
          <Skeleton className="h-8 w-32 rounded-md" />
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-3 w-36" />
          <div className="rounded-lg border border-border overflow-hidden divide-y divide-border">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex justify-between px-3 py-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-32" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function BrokerManagement({
  brokers,
  onBrokersChange,
  onBrokerSelect,
  selectedBrokerId,
  isLoading = false,
  onStatusUpdate,
}: Props) {
  const [internalSelectedId, setInternalSelectedId] = useState<string>(brokers[0]?.id ?? '')
  const [showForm, setShowForm] = useState(false)
  const [editBroker, setEditBroker] = useState<KafkaBroker | null>(null)

  // Use external selectedBrokerId if provided
  const activeId = selectedBrokerId ?? internalSelectedId
  const selected = brokers.find(b => b.id === activeId) ?? brokers[0]

  const handleSelectBroker = (id: string) => {
    setInternalSelectedId(id)
    onBrokerSelect?.(id)
  }

  // Notify parent of initial selection when brokers first load
  React.useEffect(() => {
    if (brokers.length > 0 && !selectedBrokerId) {
      onBrokerSelect?.(brokers[0].id)
    }
  }, [brokers.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAdd = (broker: KafkaBroker) => {
    onBrokersChange([...brokers, broker])
    handleSelectBroker(broker.id)
    setShowForm(false)
    toast.success(`Broker "${broker.name}" added`)
  }

  const handleEdit = (broker: KafkaBroker) => {
    onBrokersChange(brokers.map(b => b.id === broker.id ? broker : b))
    setEditBroker(null)
    toast.success('Broker updated')
  }

  return (
    <>
      {/* Section header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Kafka Brokers</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage Kafka clusters used by delivery workers.</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus className="h-3.5 w-3.5 mr-1.5" />Add Broker
        </Button>
      </div>

      {/* Master-detail */}
      <div className="rounded-xl border border-border bg-card overflow-hidden" style={{ minHeight: 520 }}>
        <div className="flex h-full" style={{ minHeight: 520 }}>
          {/* List */}
          <div className="w-[35%] border-r border-border flex flex-col">
            <div className="px-3 py-3 border-b border-border">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Brokers</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <BrokerListSkeleton />
              ) : (
                <div className="p-2 space-y-1">
                  {brokers.length === 0 ? (
                    <p className="text-xs text-muted-foreground px-3 py-4">No brokers configured.</p>
                  ) : (
                    brokers.map(broker => (
                      <BrokerListItem
                        key={broker.id}
                        broker={broker}
                        isSelected={broker.id === (selected?.id ?? '')}
                        onClick={() => handleSelectBroker(broker.id)}
                      />
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Detail */}
          <div className="flex-1 overflow-hidden">
            {isLoading ? (
              <BrokerDetailSkeleton />
            ) : (
              <AnimatePresence mode="wait">
                {selected && (
                  <motion.div
                    key={selected.id}
                    variants={slideUp}
                    initial="initial"
                    animate="enter"
                    exit="exit"
                    className="h-full"
                  >
                    <BrokerDetailPanel
                      broker={selected}
                      onEdit={() => setEditBroker(selected)}
                      onTestConnection={() => {}}
                      onStatusUpdate={onStatusUpdate}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* Add broker form */}
      <BrokerForm
        open={showForm || editBroker !== null}
        broker={editBroker}
        onClose={() => { setShowForm(false); setEditBroker(null) }}
        onSubmit={editBroker ? handleEdit : handleAdd}
      />
    </>
  )
}
