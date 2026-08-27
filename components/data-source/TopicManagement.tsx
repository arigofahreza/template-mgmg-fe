'use client'

import { useState, useMemo } from 'react'
import { type WorkerAPI } from '@/lib/api/workers'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Database } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { KafkaTopic, TopicStatus } from '@/lib/store/kafka-types'
import { Skeleton } from '@/components/ui/skeleton'

interface Props {
  topics: KafkaTopic[]
  onTopicsChange: (topics: KafkaTopic[]) => void
  isLoading?: boolean
  onViewInCatalog?: (topic: KafkaTopic) => void
  workers?: WorkerAPI[]
}

function TopicStatusBadge({ status }: { status: TopicStatus }) {
  const cfg: Record<TopicStatus, { label: string; dot: string }> = {
    active: { label: 'Active', dot: 'bg-green-500' },
    inactive: { label: 'Inactive', dot: 'bg-muted-foreground' },
    unavailable: { label: 'Unavailable', dot: 'bg-destructive' },
  }
  const { label, dot } = cfg[status]
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span className={cn('h-1.5 w-1.5 rounded-full flex-shrink-0', dot)} />
      {label}
    </span>
  )
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-8 mx-auto" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-6 w-28 ml-auto rounded-md" />
        </div>
      ))}
    </div>
  )
}

export function TopicManagement({ topics, onTopicsChange: _onTopicsChange, isLoading = false, onViewInCatalog, workers = [] }: Props) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return topics.filter(t => !q || t.name.toLowerCase().includes(q))
  }, [topics, search])

  const topicWorkerMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const w of workers) {
      for (const t of w.topics) {
        map.set(t, w.name)
      }
    }
    return map
  }, [workers])

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Topic Management</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Topics available on selected broker. Click &ldquo;Inspect&rdquo; to view messages.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder="Search topics..."
          className="pl-8"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-2.5 bg-muted/30 border-b border-border">
          {['TOPIC', 'PARTITIONS', 'STATUS', 'WORKER', ''].map(h => (
            <span key={h} className={cn('text-xs font-semibold text-muted-foreground uppercase tracking-wider', h === '' && 'text-right')}>
              {h}
            </span>
          ))}
        </div>

        {isLoading ? (
          <TableSkeleton />
        ) : (
          <AnimatePresence>
            {filtered.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-muted-foreground">
                  {topics.length === 0 ? 'No topics found on this broker.' : 'No topics match your search.'}
                </p>
              </div>
            ) : (
              filtered.map((topic, i) => (
                <motion.div
                  key={topic.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.015 }}
                  className="grid grid-cols-[1fr_80px_100px_180px_140px] gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-muted/20 transition-colors items-center"
                >
                  <span className="text-sm font-mono font-medium text-foreground truncate">{topic.name}</span>
                  <span className="text-xs text-muted-foreground text-center">{topic.partitions}</span>
                  <TopicStatusBadge status={topic.status} />
                  <div>
                    {(() => {
                      const workerName = topicWorkerMap.get(topic.name)
                      return workerName ? (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                          {workerName}
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )
                    })()}
                  </div>
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-xs gap-1.5"
                      onClick={() => onViewInCatalog?.(topic)}
                    >
                      <Database className="h-3 w-3" />
                      Inspect
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        )}
      </div>

      {!isLoading && (
        <p className="text-xs text-muted-foreground mt-2">{filtered.length} of {topics.length} topics</p>
      )}
    </>
  )
}
