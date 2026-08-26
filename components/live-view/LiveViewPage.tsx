'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Mail, MessageCircle, Smartphone, Wifi, WifiOff, Loader2, X } from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { PhoneMockup } from './PhoneMockup'
import { WAFeed } from './WAFeed'
import { SMSFeed } from './SMSFeed'
import { EmailInbox } from './EmailInbox'
import type { LiveChannel } from '@/lib/types/live-view'
import { cn } from '@/lib/utils'

export function LiveViewPage() {
  const { messages, status, clear } = useWebSocket()
  const [activeTab, setActiveTab] = useState<LiveChannel>('email')

  const counts = {
    email: messages.email.length,
    wa: messages.wa.length,
    sms: messages.sms.length,
  }

  const StatusIcon =
    status === 'connected' ? Wifi :
    status === 'connecting' ? Loader2 :
    WifiOff

  const statusColor =
    status === 'connected' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
    status === 'connecting' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
    'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'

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
            onClick={() => clear(activeTab)}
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

        {/* Email tab — inbox list */}
        <TabsContent value="email" className="mt-4">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                Inbox
              </h2>
              <span className="text-xs text-muted-foreground">{counts.email} message{counts.email !== 1 ? 's' : ''}</span>
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              <EmailInbox events={messages.email} />
            </div>
          </div>
        </TabsContent>

        {/* WhatsApp tab — phone mockup */}
        <TabsContent value="wa" className="mt-4">
          <div className="flex justify-center py-4">
            <PhoneMockup channel="wa">
              <WAFeed events={messages.wa} />
            </PhoneMockup>
          </div>
        </TabsContent>

        {/* SMS tab — phone mockup */}
        <TabsContent value="sms" className="mt-4">
          <div className="flex justify-center py-4">
            <PhoneMockup channel="sms">
              <SMSFeed events={messages.sms} />
            </PhoneMockup>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
