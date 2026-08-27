'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Plus, Settings, Tags, RotateCcw, Trash2, Server, Cpu, Radio,
  AlertTriangle, CheckCircle2, X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { staggerContainer, staggerItem } from '@/lib/animations'
import {
  fetchWorkers, createWorker, updateWorker, updateWorkerTopics,
  restartWorker, deleteWorker,
  type WorkerAPI, type WorkerCreatePayload, type WorkerUpdatePayload, type WorkerType,
} from '@/lib/api/workers'
import { fetchBrokers, fetchTopics, type BrokerAPI, type TopicAPI } from '@/lib/api/kafka'

// ── Constants ─────────────────────────────────────────────────────────────────

const WORKER_TYPE_LABELS: Record<WorkerType, string> = {
  etl: 'ETL Engine',
  broadcast: 'Broadcast Engine',
}

const WORKER_TYPE_COLORS: Record<WorkerType, string> = {
  etl: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  broadcast: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
}

// ── Worker Form Dialog ────────────────────────────────────────────────────────

interface WorkerFormDialogProps {
  open: boolean
  onClose: () => void
  initial?: WorkerAPI
  onSaved: (w: WorkerAPI) => void
}

function WorkerFormDialog({ open, onClose, initial, onSaved }: WorkerFormDialogProps) {
  const [form, setForm] = useState({
    name: '',
    worker_type: 'etl' as WorkerType,
    description: '',
    portainer_endpoint_id: '',
    portainer_container_ids: [] as string[],
  })
  const [newContainerId, setNewContainerId] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({
        name: initial?.name ?? '',
        worker_type: initial?.worker_type ?? 'etl',
        description: initial?.description ?? '',
        portainer_endpoint_id: initial?.portainer_endpoint_id?.toString() ?? '',
        portainer_container_ids: initial?.portainer_container_ids ?? [],
      })
      setNewContainerId('')
    }
  }, [open, initial])

  const addContainerId = () => {
    const trimmed = newContainerId.trim()
    if (!trimmed || form.portainer_container_ids.includes(trimmed)) return
    setForm(p => ({ ...p, portainer_container_ids: [...p.portainer_container_ids, trimmed] }))
    setNewContainerId('')
  }

  const removeContainerId = (idx: number) => {
    setForm(p => ({ ...p, portainer_container_ids: p.portainer_container_ids.filter((_, i) => i !== idx) }))
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      const endpointId = form.portainer_endpoint_id
        ? parseInt(form.portainer_endpoint_id, 10)
        : null
      const saved = initial
        ? await updateWorker(initial.id, {
            name: form.name.trim(),
            worker_type: form.worker_type,
            description: form.description.trim() || undefined,
            portainer_endpoint_id: endpointId,
            portainer_container_ids: form.portainer_container_ids,
          } satisfies WorkerUpdatePayload)
        : await createWorker({
            name: form.name.trim(),
            worker_type: form.worker_type,
            description: form.description.trim() || undefined,
            portainer_endpoint_id: endpointId,
            portainer_container_ids: form.portainer_container_ids,
            topics: [],
          } satisfies WorkerCreatePayload)
      onSaved(saved)
      toast.success(`Worker "${saved.name}" ${initial ? 'updated' : 'created'}`)
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save worker')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Worker Config' : 'Add Worker'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Worker Name</label>
            <Input
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. etl-engine"
              className="h-8 text-sm"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Type</label>
            <Select
              value={form.worker_type}
              onValueChange={v => setForm(p => ({ ...p, worker_type: v as WorkerType }))}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="etl" className="text-sm">ETL Engine</SelectItem>
                <SelectItem value="broadcast" className="text-sm">Broadcast Engine</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Description <span className="text-muted-foreground/60">(optional)</span>
            </label>
            <Input
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="What does this worker do?"
              className="h-8 text-sm"
            />
          </div>

          <div className="rounded-lg border border-border p-3 space-y-3 bg-muted/20">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Server className="h-3 w-3" /> Portainer Instances
            </p>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Endpoint ID</label>
              <Input
                type="number"
                value={form.portainer_endpoint_id}
                onChange={e => setForm(p => ({ ...p, portainer_endpoint_id: e.target.value }))}
                placeholder="1"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Container IDs
                <span className="ml-1 text-muted-foreground/60">
                  ({form.portainer_container_ids.length} instance{form.portainer_container_ids.length !== 1 ? 's' : ''})
                </span>
              </label>
              {form.portainer_container_ids.length > 0 && (
                <div className="flex flex-col gap-1">
                  {form.portainer_container_ids.map((cid, i) => (
                    <div key={i} className="flex items-center gap-2 bg-muted/40 rounded px-2 py-1">
                      <span className="text-xs font-mono flex-1 truncate text-foreground">{cid}</span>
                      <button
                        type="button"
                        onClick={() => removeContainerId(i)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        aria-label={`Remove container ${cid}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={newContainerId}
                  onChange={e => setNewContainerId(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addContainerId() } }}
                  placeholder="Container ID (e.g. abc123de...)"
                  className="h-7 text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 flex-shrink-0"
                  onClick={addContainerId}
                  disabled={!newContainerId.trim()}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground bg-muted/40 rounded-md px-2.5 py-2">
            Topic assignments are managed separately via <strong>Edit Topics</strong> — changing topics triggers a container restart.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || !form.name.trim()}>
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Worker'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Topic Picker Dialog ───────────────────────────────────────────────────────

interface TopicPickerDialogProps {
  open: boolean
  onClose: () => void
  worker: WorkerAPI
  onSaved: (w: WorkerAPI) => void
}

function TopicPickerDialog({ open, onClose, worker, onSaved }: TopicPickerDialogProps) {
  const [brokers, setBrokers] = useState<BrokerAPI[]>([])
  const [selectedBrokerId, setSelectedBrokerId] = useState('')
  const [availableTopics, setAvailableTopics] = useState<TopicAPI[]>([])
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [loadingBrokers, setLoadingBrokers] = useState(false)
  const [loadingTopics, setLoadingTopics] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedTopics(new Set(worker.topics))
    setSearch('')
    setAvailableTopics([])
    setSelectedBrokerId('')
    setLoadingBrokers(true)
    fetchBrokers()
      .then(data => {
        setBrokers(data)
        if (data.length > 0) setSelectedBrokerId(data[0].id)
      })
      .catch(() => toast.error('Failed to load brokers'))
      .finally(() => setLoadingBrokers(false))
  }, [open, worker.topics])

  useEffect(() => {
    if (!selectedBrokerId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingTopics(true)
    fetchTopics(selectedBrokerId)
      .then(setAvailableTopics)
      .catch(() => toast.error('Failed to load topics'))
      .finally(() => setLoadingTopics(false))
  }, [selectedBrokerId])

  const filteredTopics = availableTopics.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase())
  )

  const toggleTopic = (name: string) => {
    setSelectedTopics(prev => {
      const next = new Set(prev)
      if (next.has(name)) { next.delete(name) } else { next.add(name) }
      return next
    })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await updateWorkerTopics(worker.id, [...selectedTopics])
      onSaved(updated)
      const instanceCount = worker.portainer_container_ids.length
      toast.success('Topics updated' + (instanceCount > 0 ? ` — restarting ${instanceCount} container${instanceCount !== 1 ? 's' : ''}` : ''))
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update topics')
    } finally {
      setSaving(false)
    }
  }

  const hasPortainer = !!(worker.portainer_endpoint_id && worker.portainer_container_ids.length > 0)

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tags className="h-4 w-4" />
            Edit Topics — <span className="font-mono text-sm">{worker.name}</span>
          </DialogTitle>
        </DialogHeader>

        {hasPortainer && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Saving topic changes will <strong>restart all {worker.portainer_container_ids.length} container instance{worker.portainer_container_ids.length !== 1 ? 's' : ''}</strong> via Portainer.
            </p>
          </div>
        )}

        {!hasPortainer && (
          <div className="flex items-start gap-2 rounded-lg bg-muted/40 border border-border px-3 py-2.5">
            <AlertTriangle className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              No Portainer containers configured — topics will be saved but no restart triggered.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {/* Broker selector */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Broker</label>
            {loadingBrokers ? (
              <Skeleton className="h-8 w-full" />
            ) : (
              <Select value={selectedBrokerId} onValueChange={setSelectedBrokerId}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Select broker..." />
                </SelectTrigger>
                <SelectContent>
                  {brokers.map(b => (
                    <SelectItem key={b.id} value={b.id} className="text-sm">
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Topic search */}
          <Input
            placeholder="Filter topics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-8 text-sm"
          />

          {/* Topic list */}
          <div className="max-h-52 overflow-y-auto rounded-lg border border-border divide-y divide-border">
            {loadingTopics ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2.5 px-3 py-2">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-3 w-48" />
                </div>
              ))
            ) : filteredTopics.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {availableTopics.length === 0
                  ? 'Select a broker to load topics'
                  : 'No topics match filter'}
              </p>
            ) : (
              filteredTopics.map(t => (
                <label
                  key={t.name}
                  className="flex items-center gap-2.5 px-3 py-2 hover:bg-muted/30 cursor-pointer"
                >
                  <Checkbox
                    checked={selectedTopics.has(t.name)}
                    onCheckedChange={() => toggleTopic(t.name)}
                    className="flex-shrink-0"
                  />
                  <span className="text-xs font-mono text-foreground truncate">{t.name}</span>
                </label>
              ))
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {selectedTopics.size} topic{selectedTopics.size !== 1 ? 's' : ''} selected
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Topics'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Worker Card ───────────────────────────────────────────────────────────────

interface WorkerCardProps {
  worker: WorkerAPI
  onEdit: (w: WorkerAPI) => void
  onEditTopics: (w: WorkerAPI) => void
  onRestart: (w: WorkerAPI) => void
  onDelete: (w: WorkerAPI) => void
}

function WorkerCard({ worker, onEdit, onEditTopics, onRestart, onDelete }: WorkerCardProps) {
  const hasPortainer = !!(worker.portainer_endpoint_id && worker.portainer_container_ids.length > 0)

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground truncate">{worker.name}</span>
            <span className={cn(
              'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
              WORKER_TYPE_COLORS[worker.worker_type]
            )}>
              {WORKER_TYPE_LABELS[worker.worker_type]}
            </span>
          </div>
          {worker.description && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{worker.description}</p>
          )}
        </div>
        {/* Portainer status */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {hasPortainer ? (
            <span className="flex items-center gap-1 text-[10px] text-green-600 dark:text-green-400">
              <CheckCircle2 className="h-3 w-3" />
              {worker.portainer_container_ids.length} instance{worker.portainer_container_ids.length !== 1 ? 's' : ''}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <AlertTriangle className="h-3 w-3" />
              No containers
            </span>
          )}
        </div>
      </div>

      {/* Topics */}
      <div>
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
          Subscribed Topics ({worker.topics.length})
        </p>
        {worker.topics.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">No topics assigned</p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {worker.topics.map(t => (
              <span
                key={t}
                className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 pt-1 border-t border-border flex-wrap">
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onEditTopics(worker)}
          aria-label="Edit topics"
        >
          <Tags className="h-3 w-3" /> Edit Topics
        </Button>
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onEdit(worker)}
          aria-label="Edit config"
        >
          <Settings className="h-3 w-3" /> Config
        </Button>
        <Button
          variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5"
          onClick={() => onRestart(worker)}
          disabled={!hasPortainer}
          aria-label="Restart container"
          title={!hasPortainer ? 'No Portainer container configured' : undefined}
        >
          <RotateCcw className="h-3 w-3" /> Restart
        </Button>
        <Button
          variant="ghost" size="sm" className="h-7 w-7 p-0 ml-auto text-destructive hover:text-destructive"
          onClick={() => onDelete(worker)}
          aria-label="Delete worker"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export function WorkerManagement() {
  const [workers, setWorkers] = useState<WorkerAPI[]>([])
  const [loading, setLoading] = useState(true)

  const [addOpen, setAddOpen] = useState(false)
  const [editWorker, setEditWorker] = useState<WorkerAPI | null>(null)
  const [topicWorker, setTopicWorker] = useState<WorkerAPI | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setWorkers(await fetchWorkers())
    } catch {
      toast.error('Failed to load workers')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load]) // eslint-disable-line react-hooks/set-state-in-effect

  const handleRestart = async (worker: WorkerAPI) => {
    if (!confirm(`Restart container for "${worker.name}"? This will briefly interrupt the worker.`)) return
    try {
      await restartWorker(worker.id)
      toast.success(`"${worker.name}" restart triggered`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Restart failed')
    }
  }

  const handleDelete = async (worker: WorkerAPI) => {
    if (!confirm(`Delete worker config "${worker.name}"? This cannot be undone.`)) return
    try {
      await deleteWorker(worker.id)
      setWorkers(prev => prev.filter(w => w.id !== worker.id))
      toast.success(`"${worker.name}" deleted`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const handleSaved = (saved: WorkerAPI) => {
    setWorkers(prev => {
      const existing = prev.find(w => w.id === saved.id)
      return existing
        ? prev.map(w => w.id === saved.id ? saved : w)
        : [...prev, saved]
    })
  }

  const totalWithPortainer = workers.filter(
    w => w.portainer_endpoint_id && w.portainer_container_ids.length > 0
  ).length

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-6">
      {/* Header */}
      <motion.div variants={staggerItem} className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Worker Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure ETL and Broadcast engine topic subscriptions. Topic changes trigger a container restart.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2 h-9">
          <Plus className="h-4 w-4" /> Add Worker
        </Button>
      </motion.div>

      {/* Stat cards */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card px-4 py-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Total Workers</span>
          </div>
          <div className="text-2xl font-bold text-foreground tabular-nums">{workers.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Radio className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Portainer Configured</span>
          </div>
          <div className="text-2xl font-bold text-foreground tabular-nums">{totalWithPortainer}</div>
          <div className="text-xs text-muted-foreground mt-0.5">can auto-restart</div>
        </div>
      </motion.div>

      {/* Worker grid */}
      <motion.div variants={staggerItem}>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-64" />
                <div className="flex gap-1.5">
                  {Array.from({ length: 3 }).map((_, j) => <Skeleton key={j} className="h-5 w-24 rounded" />)}
                </div>
              </div>
            ))}
          </div>
        ) : workers.length === 0 ? (
          <div className="rounded-xl border border-border bg-card py-16 text-center">
            <Cpu className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No workers configured yet.</p>
            <Button variant="outline" className="mt-4 gap-2" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add First Worker
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workers.map(worker => (
              <WorkerCard
                key={worker.id}
                worker={worker}
                onEdit={setEditWorker}
                onEditTopics={setTopicWorker}
                onRestart={handleRestart}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Dialogs */}
      <WorkerFormDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={handleSaved}
      />

      {editWorker && (
        <WorkerFormDialog
          open={!!editWorker}
          onClose={() => setEditWorker(null)}
          initial={editWorker}
          onSaved={w => { handleSaved(w); setEditWorker(null) }}
        />
      )}

      {topicWorker && (
        <TopicPickerDialog
          open={!!topicWorker}
          onClose={() => setTopicWorker(null)}
          worker={topicWorker}
          onSaved={w => { handleSaved(w); setTopicWorker(null) }}
        />
      )}
    </motion.div>
  )
}
