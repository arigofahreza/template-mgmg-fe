'use client'

import { useState } from 'react'
import { Loader2, Eye, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { KafkaTopic, KafkaMessage } from '@/lib/store/kafka-types'
import { fetchMessages, MessageAPI } from '@/lib/api/kafka'
import { MessageInspector } from './MessageInspector'

interface Props {
  topic: KafkaTopic
}

type OffsetReset = 'earliest' | 'latest'

function apiMsgToKafka(m: MessageAPI, topicName: string): KafkaMessage {
  return {
    id: `${topicName}-${m.partition}-${m.offset}`,
    topic: topicName,
    partition: m.partition,
    offset: m.offset,
    timestamp: new Date(m.timestamp_ms).toISOString(),
    key: m.key ?? '',
    headers: m.headers,
    value: m.value as Record<string, unknown>,
  }
}

function MessageRow({
  msg,
  topicName,
  onInspect,
}: {
  msg: MessageAPI
  topicName: string
  onInspect: () => void
}) {
  const ts = new Date(msg.timestamp_ms).toLocaleTimeString()
  const preview = (typeof msg.value === 'string' ? msg.value : JSON.stringify(msg.value)).slice(0, 80)

  return (
    <div
      className="grid grid-cols-[60px_100px_90px_140px_1fr_40px] gap-3 px-4 py-2.5 border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer group"
      onClick={onInspect}
    >
      <span className="text-xs font-mono text-muted-foreground self-center">{msg.partition}</span>
      <span className="text-xs font-mono text-muted-foreground self-center">{msg.offset.toLocaleString()}</span>
      <span className="text-xs text-muted-foreground self-center">{ts}</span>
      <span className="text-xs font-mono text-foreground truncate self-center">{msg.key ?? '—'}</span>
      <span className="text-xs text-muted-foreground truncate self-center font-mono">{preview}</span>
      <div className="self-center flex justify-end">
        <Eye className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
    </div>
  )
}

export function DatasetCatalog({ topic }: Props) {
  const [offsetReset, setOffsetReset] = useState<OffsetReset>('latest')
  const [messages, setMessages] = useState<MessageAPI[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)
  const [inspecting, setInspecting] = useState<KafkaMessage | null>(null)

  const handleFetch = async () => {
    setIsLoading(true)
    try {
      const data = await fetchMessages(topic.name, 50, offsetReset)
      setMessages(data)
      setHasFetched(true)
      if (data.length === 0) {
        toast.info('No messages found in this topic')
      } else {
        toast.success(`Fetched ${data.length} messages from ${offsetReset}`)
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fetch failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Dataset Catalog</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Inspecting topic{' '}
            <span className="font-mono text-foreground bg-muted px-1.5 py-0.5 rounded text-xs">{topic.name}</span>
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex rounded-md border border-border overflow-hidden text-xs">
          {(['latest', 'earliest'] as OffsetReset[]).map(o => (
            <button
              key={o}
              onClick={() => setOffsetReset(o)}
              className={cn(
                'px-3 py-1.5 font-medium transition-colors capitalize',
                offsetReset === o ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {o}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={handleFetch} disabled={isLoading}>
          {isLoading
            ? <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Fetching...</>
            : <><RefreshCw className="h-3.5 w-3.5 mr-1.5" />{hasFetched ? 'Re-fetch' : 'Fetch 50 Messages'}</>
          }
        </Button>

        {hasFetched && !isLoading && (
          <span className="text-xs text-muted-foreground">
            {messages.length} messages · from <span className="font-mono">{offsetReset}</span>
          </span>
        )}
      </div>

      {/* Info */}
      <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-muted/40 border border-border mb-4 text-xs text-muted-foreground">
        <Eye className="h-3.5 w-3.5 flex-shrink-0" />
        Read-only — unique consumer group per fetch, no offsets committed.
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-[60px_100px_90px_140px_1fr_40px] gap-3 px-4 py-2.5 bg-muted/30 border-b border-border">
          {['PARTITION', 'OFFSET', 'TIMESTAMP', 'KEY', 'PAYLOAD PREVIEW', ''].map(h => (
            <span key={h} className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{h}</span>
          ))}
        </div>

        {!hasFetched ? (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">
              Select <span className="font-semibold">latest</span> or <span className="font-semibold">earliest</span>, then click &ldquo;Fetch 50 Messages&rdquo;.
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">No messages found in this topic.</p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <MessageRow
              key={`${msg.partition}-${msg.offset}-${i}`}
              msg={msg}
              topicName={topic.name}
              onInspect={() => setInspecting(apiMsgToKafka(msg, topic.name))}
            />
          ))
        )}
      </div>

      {hasFetched && messages.length > 0 && (
        <p className="text-xs text-muted-foreground mt-2">
          Showing {messages.length} sampled messages · {topic.partitions} partition{topic.partitions !== 1 ? 's' : ''}
        </p>
      )}

      <MessageInspector
        message={inspecting}
        open={inspecting !== null}
        onClose={() => setInspecting(null)}
      />
    </>
  )
}
