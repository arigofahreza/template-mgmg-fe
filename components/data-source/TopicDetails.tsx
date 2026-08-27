'use client'

import React, { useState } from 'react'
import { Loader2, Pause, Play, Edit2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { KafkaTopic, SubscriptionStatus } from '@/lib/store/kafka-types'
import { MOCK_BROKERS, MOCK_WORKERS } from '@/lib/mock-data/kafka-data'

interface Props {
  topic: KafkaTopic | null
  open: boolean
  onClose: () => void
  onUpdate: (topic: KafkaTopic) => void
}

function InfoRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground flex-shrink-0 w-40">{label}</span>
      <span className={cn('text-xs text-foreground text-right', mono && 'font-mono')}>{value}</span>
    </div>
  )
}

function SubBadge({ status }: { status: SubscriptionStatus }) {
  const cfg: Record<SubscriptionStatus, { label: string; cls: string }> = {
    'subscribed': { label: 'Subscribed', cls: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400' },
    'not-subscribed': { label: 'Not Subscribed', cls: 'bg-muted text-muted-foreground' },
    'paused': { label: 'Paused', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' },
  }
  const { label, cls } = cfg[status]
  return <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', cls)}>{label}</span>
}

export function TopicDetails({ topic, open, onClose, onUpdate }: Props) {
  const [editingSub, setEditingSub] = useState(false)
  const [consumerGroup, setConsumerGroup] = useState('')
  const [autoStart, setAutoStart] = useState(true)
  const [selectedWorkers, setSelectedWorkers] = useState<string[]>([])
  const [subscribing, setSubscribing] = useState(false)

  const broker = topic ? MOCK_BROKERS.find(b => b.id === topic.brokerId) : null

  const openSubEditor = () => {
    if (!topic) return
    setConsumerGroup(topic.consumerGroup ?? '')
    setSelectedWorkers(topic.workerIds)
    setAutoStart(true)
    setEditingSub(true)
  }

  const handleSubscribe = async () => {
    if (!topic) return
    setSubscribing(true)
    await new Promise(r => setTimeout(r, 1000))
    setSubscribing(false)
    setEditingSub(false)
    onUpdate({ ...topic, subscriptionStatus: 'subscribed', consumerGroup, workerIds: selectedWorkers })
    toast.success(`Subscribed to ${topic.name}`)
  }

  const handlePause = async () => {
    if (!topic) return
    const next: SubscriptionStatus = topic.subscriptionStatus === 'paused' ? 'subscribed' : 'paused'
    onUpdate({ ...topic, subscriptionStatus: next })
    toast.success(next === 'paused' ? 'Subscription paused' : 'Subscription resumed')
  }

  const toggleWorker = (wId: string) => {
    setSelectedWorkers(prev => prev.includes(wId) ? prev.filter(w => w !== wId) : [...prev, wId])
  }

  if (!topic) return null

  const isSubscribed = topic.subscriptionStatus === 'subscribed'
  const isPaused = topic.subscriptionStatus === 'paused'
  const notSubscribed = topic.subscriptionStatus === 'not-subscribed'

  return (
    <Sheet open={open} onOpenChange={v => { if (!v) { onClose(); setEditingSub(false) } }}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-0">
        <SheetHeader className="px-5 py-4 border-b border-border">
          <SheetTitle className="font-mono text-sm">{topic.name}</SheetTitle>
          <SheetDescription>
            <SubBadge status={topic.subscriptionStatus} />
          </SheetDescription>
        </SheetHeader>

        <div className="p-5 space-y-6">
          {/* Kafka config */}
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Kafka Configuration</h4>
            <div className="rounded-lg border border-border bg-card">
              <InfoRow label="Broker" value={broker?.name ?? topic.brokerId} />
              <InfoRow label="Partitions" value={topic.partitions} />
              <InfoRow label="Replication Factor" value={topic.replicationFactor} />
              <InfoRow label="Retention" value={topic.retention} />
              <InfoRow label="Cleanup Policy" value={topic.cleanupPolicy} />
              <InfoRow label="Compression" value={topic.compression} />
              <InfoRow label="Max Message Size" value={topic.maxMessageSize} />
            </div>
          </section>

          {/* Activity */}
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Activity</h4>
            <div className="rounded-lg border border-border bg-card">
              <InfoRow label="Message Count" value={<span className="font-mono">{topic.messageCount}</span>} />
              <InfoRow label="Message Rate" value={<span className="font-mono">{topic.messageRate} msg/min</span>} />
              <InfoRow label="Last Message" value={topic.lastMessage} />
            </div>
          </section>

          {/* Subscription Management */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subscription</h4>
              {(isSubscribed || isPaused) && !editingSub && (
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handlePause}>
                    {isPaused ? <Play className="h-3 w-3 mr-1" /> : <Pause className="h-3 w-3 mr-1" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={openSubEditor}>
                    <Edit2 className="h-3 w-3 mr-1" />Edit
                  </Button>
                </div>
              )}
            </div>

            {!editingSub && (isSubscribed || isPaused) && (
              <div className="rounded-lg border border-border bg-card">
                <InfoRow label="Consumer Group" value={<span className="font-mono text-xs">{topic.consumerGroup ?? '—'}</span>} />
                <InfoRow label="Workers" value={`${topic.workerIds.length} assigned`} />
                <InfoRow label="Partitions Assigned" value={<span className="font-mono">{topic.partitions} / {topic.partitions}</span>} />
              </div>
            )}

            {!editingSub && notSubscribed && (
              <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                <span className="text-sm text-muted-foreground">Not subscribed to this topic</span>
                <Button size="sm" onClick={openSubEditor}>Subscribe</Button>
              </div>
            )}

            {editingSub && (
              <div className="rounded-lg border border-border bg-card p-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cg-input">Consumer Group</Label>
                  <Input
                    id="cg-input"
                    className="font-mono"
                    placeholder="delivery-whatsapp"
                    value={consumerGroup}
                    onChange={e => setConsumerGroup(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Workers in the same consumer group share topic partitions.</p>
                </div>

                <div className="space-y-1.5">
                  <Label>Assigned Workers</Label>
                  <div className="space-y-1.5">
                    {MOCK_WORKERS.map(w => (
                      <div key={w.id} className="flex items-center gap-2.5">
                        <Checkbox
                          id={`worker-${w.id}`}
                          checked={selectedWorkers.includes(w.id)}
                          onCheckedChange={() => toggleWorker(w.id)}
                        />
                        <label htmlFor={`worker-${w.id}`} className="flex items-center gap-2 text-sm cursor-pointer">
                          <span className="font-mono text-xs">{w.name}</span>
                          <span className="text-xs text-muted-foreground">({w.consumerGroups.length} groups)</span>
                        </label>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{selectedWorkers.length} workers assigned</p>
                </div>

                <div className="flex items-center justify-between">
                  <Label>Auto Start</Label>
                  <Switch checked={autoStart} onCheckedChange={setAutoStart} />
                </div>

                <div className="flex items-center gap-2 justify-end pt-1">
                  <Button variant="outline" size="sm" onClick={() => setEditingSub(false)}>Cancel</Button>
                  <Button size="sm" onClick={handleSubscribe} disabled={subscribing || !consumerGroup.trim()}>
                    {subscribing && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                    {isSubscribed || isPaused ? 'Update Subscription' : 'Subscribe'}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
