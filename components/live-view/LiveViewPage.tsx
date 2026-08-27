'use client'

import { useState, useCallback } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Mail, MessageCircle, Smartphone, Wifi, WifiOff, Loader2, X, Hash, FileText, User, PhoneCall, Clock, CheckCircle2 } from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { PhoneMockup } from './PhoneMockup'
import { WAFeed } from './WAFeed'
import { SMSFeed } from './SMSFeed'
import { EmailInbox } from './EmailInbox'
import type { LiveChannel, LiveEvent } from '@/lib/types/live-view'
import { cn } from '@/lib/utils'

const MAX_MESSAGES = 200

function formatTs(ts: string | undefined): string {
  if (!ts) return '—'
  const d = new Date(ts.replace(' ', 'T'))
  if (isNaN(d.getTime())) return ts
  return d.toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function EventMetadataCard({ event, channel }: { event: LiveEvent; channel: LiveChannel }) {
  const rows: { icon: React.ReactNode; label: string; value: string; mono?: boolean }[] = [
    {
      icon: <Hash className="h-3 w-3" />,
      label: 'Event ID',
      value: event.event_id ?? event.id,
      mono: true,
    },
    ...(event.template_id ? [{
      icon: <FileText className="h-3 w-3" />,
      label: 'Template ID',
      value: event.template_id,
      mono: true,
    }] : []),
    {
      icon: <User className="h-3 w-3" />,
      label: 'Sender',
      value: event.sender ?? event.from_name ?? '—',
    },
    {
      icon: <PhoneCall className="h-3 w-3" />,
      label: 'Receiver',
      value: event.receiver ?? event.to ?? '—',
    },
    {
      icon: <Clock className="h-3 w-3" />,
      label: 'Timestamp',
      value: formatTs(event.timestamp),
    },
    {
      icon: <CheckCircle2 className="h-3 w-3" />,
      label: 'Status',
      value: event.status,
    },
  ]

  const channelLabel = channel === 'wa' ? 'WhatsApp' : 'SMS'

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden w-64 flex-shrink-0 self-start">
      <div className="px-4 py-3 border-b border-border">
        <p className="text-xs font-semibold text-foreground">Latest {channelLabel} Event</p>
      </div>
      <div className="divide-y divide-border">
        {rows.map(r => (
          <div key={r.label} className="px-4 py-2.5 flex items-start gap-2.5">
            <span className="text-muted-foreground mt-0.5 flex-shrink-0">{r.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">{r.label}</p>
              <p className={cn(
                'text-xs text-foreground break-all leading-snug',
                r.mono && 'font-mono text-[10px]'
              )}>
                {r.value}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function LiveViewPage() {
  const [activeTab, setActiveTab] = useState<LiveChannel>('email')
  const [messages, setMessages] = useState<Record<LiveChannel, LiveEvent[]>>({
    email: [],
    wa: [],
    sms: [],
  })

  const handleMessage = useCallback((event: LiveEvent) => {
    setMessages(prev => {
      const ch = event.channel in prev ? event.channel : 'email'
      return {
        ...prev,
        [ch]: [...prev[ch], event].slice(-MAX_MESSAGES),
      }
    })
  }, [])

  const { status } = useWebSocket(activeTab, handleMessage)

  const counts = {
    email: messages.email.length,
    wa: messages.wa.length,
    sms: messages.sms.length,
  }

  const clearActive = () => setMessages(prev => ({ ...prev, [activeTab]: [] }))

  const StatusIcon =
    status === 'connected' ? Wifi :
    status === 'connecting' ? Loader2 :
    WifiOff

  const statusColor =
    status === 'connected' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
    status === 'connecting' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
    'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'

  const latestWA  = messages.wa[messages.wa.length - 1]
  const latestSMS = messages.sms[messages.sms.length - 1]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live View</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Real-time preview of outgoing notifications.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className={cn('flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full', statusColor)}>
            <StatusIcon className={cn('h-3 w-3', status === 'connecting' && 'animate-spin')} />
            <span className="capitalize">{status}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={clearActive}
            className="h-8 gap-1.5 text-xs"
          >
            <X className="h-3 w-3" />
            Clear
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as LiveChannel)}>
        <TabsList className="h-9">
          <TabsTrigger value="email" className="gap-2 text-xs">
            <Mail className="h-3.5 w-3.5" />
            Email
            {counts.email > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 min-w-4 px-1 font-semibold">
                {counts.email > 99 ? '99+' : counts.email}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="wa" className="gap-2 text-xs">
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
            {counts.wa > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 min-w-4 px-1 font-semibold">
                {counts.wa > 99 ? '99+' : counts.wa}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sms" className="gap-2 text-xs">
            <Smartphone className="h-3.5 w-3.5" />
            SMS
            {counts.sms > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 min-w-4 px-1 font-semibold">
                {counts.sms > 99 ? '99+' : counts.sms}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Email tab */}
        <TabsContent value="email" className="mt-4">
          <EmailInbox events={messages.email} />
        </TabsContent>

        {/* WhatsApp tab */}
        <TabsContent value="wa" className="mt-4">
          <div className="flex gap-6 items-start justify-center flex-wrap">
            <PhoneMockup channel="wa">
              <WAFeed events={messages.wa} />
            </PhoneMockup>
            {latestWA && <EventMetadataCard event={latestWA} channel="wa" />}
          </div>
        </TabsContent>

        {/* SMS tab */}
        <TabsContent value="sms" className="mt-4">
          <div className="flex gap-6 items-start justify-center flex-wrap">
            <PhoneMockup channel="sms">
              <SMSFeed events={messages.sms} />
            </PhoneMockup>
            {latestSMS && <EventMetadataCard event={latestSMS} channel="sms" />}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
