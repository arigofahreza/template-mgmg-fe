'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { staggerContainer, staggerItem, slideUp } from '@/lib/animations'
import {
  ChannelConfig, RateLimitConfig, RetryConfig, ChannelAccount,
  DeliveryChannel, QueueBehavior, FinalAction,
} from '@/lib/store/delivery-types'
import {
  DEFAULT_CHANNEL_CONFIGS,
  DEFAULT_RATE_LIMITS,
  DEFAULT_RETRY_CONFIGS,
} from '@/lib/mock-data/delivery-config'
import {
  fetchRateLimits, updateRateLimit, RateLimitAPI,
  fetchRetryConfigs, updateRetryConfig, RetryConfigAPI,
  fetchChannelConfigs, updateChannelConfig, ChannelConfigAPI,
  fetchAccounts, createAccount, updateAccount, deleteAccount, ChannelAccountAPI,
} from '@/lib/api/delivery'
import { ChannelManagement } from './ChannelManagement'
import { RateLimitConfiguration } from './RateLimitConfiguration'
import { RetryConfiguration } from './RetryConfiguration'
import { AccountManagement } from './AccountManagement'
import {
  ChannelManagementSkeleton,
  RateLimitSkeleton,
  RetryConfigSkeleton,
  AccountManagementSkeleton,
} from './DeliverySkeletons'

type PrimaryTab = 'channels' | 'rate-limits' | 'retry' | 'accounts'

function deepEqual(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}

const TAB_LABELS: Record<PrimaryTab, string> = {
  channels: 'Channel Management',
  'rate-limits': 'Rate Limits',
  retry: 'Retry Configuration',
  accounts: 'Account Management',
}

// ── Mapping helpers ───────────────────────────────────────────────────────────

const DB_TO_FE_FINAL: Record<string, FinalAction> = {
  drop: 'discard',
  dead_letter: 'dead-letter',
  alert: 'mark-failed',
}

const FE_TO_DB_FINAL: Record<FinalAction, string> = {
  discard: 'drop',
  'dead-letter': 'dead_letter',
  'mark-failed': 'alert',
}

function apiToFERateLimit(r: RateLimitAPI): RateLimitConfig {
  return {
    channel: r.channel as DeliveryChannel,
    enabled: r.is_enabled,
    limit: r.max_requests,
    queueBehavior: r.queue_behavior as QueueBehavior,
    throttle_ms: r.throttle_ms,
  }
}

function apiToFERetry(r: RetryConfigAPI): RetryConfig {
  return {
    channel: r.name as DeliveryChannel,
    enabled: r.enabled,
    maxAttempts: r.max_retries,
    initialDelay: r.initial_delay_seconds,
    finalAction: DB_TO_FE_FINAL[r.final_action] ?? 'mark-failed',
  }
}

function apiToFEChannel(r: ChannelConfigAPI): ChannelConfig {
  return {
    channel: r.channel as DeliveryChannel,
    enabled: r.enabled,
    capabilities: r.capabilities,
  }
}

function apiToFEAccount(r: ChannelAccountAPI): ChannelAccount {
  return {
    id: r.id,
    channel: r.channel as DeliveryChannel,
    name: r.name,
    isDefault: r.is_default,
    enabled: r.enabled,
    config: r.config,
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DeliveryManagement() {
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('channels')
  const [pendingTab, setPendingTab] = useState<PrimaryTab | null>(null)
  const [showUnsaved, setShowUnsaved] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const [channels, setChannels] = useState<ChannelConfig[]>(DEFAULT_CHANNEL_CONFIGS)
  const [rateLimits, setRateLimits] = useState<RateLimitConfig[]>(DEFAULT_RATE_LIMITS)
  const [retryConfigs, setRetryConfigs] = useState<RetryConfig[]>(DEFAULT_RETRY_CONFIGS)
  const [accounts, setAccounts] = useState<ChannelAccount[]>([])

  const [savedChannels, setSavedChannels] = useState<ChannelConfig[]>(DEFAULT_CHANNEL_CONFIGS)
  const [savedRateLimits, setSavedRateLimits] = useState<RateLimitConfig[]>(DEFAULT_RATE_LIMITS)
  const [savedRetryConfigs, setSavedRetryConfigs] = useState<RetryConfig[]>(DEFAULT_RETRY_CONFIGS)
  const [savedAccounts, setSavedAccounts] = useState<ChannelAccount[]>([])

  const loadAll = useCallback(async () => {
    try {
      const [rl, rc, cc] = await Promise.all([
        fetchRateLimits(),
        fetchRetryConfigs(),
        fetchChannelConfigs(),
      ])
      const fRL = rl.map(apiToFERateLimit)
      const fRC = rc.map(apiToFERetry)
      const fCC = cc.map(apiToFEChannel)
      setRateLimits(fRL); setSavedRateLimits(fRL)
      setRetryConfigs(fRC); setSavedRetryConfigs(fRC)
      setChannels(fCC); setSavedChannels(fCC)
    } catch {
      // keep seeded defaults for rate-limits, retry, channel configs on error
    }
    try {
      const ac = await fetchAccounts()
      const fAC = ac.map(apiToFEAccount)
      setAccounts(fAC); setSavedAccounts(fAC)
    } catch {
      setAccounts([]); setSavedAccounts([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { loadAll() }, [loadAll]) // eslint-disable-line react-hooks/set-state-in-effect

  const isDirty =
    !deepEqual(channels, savedChannels) ||
    !deepEqual(rateLimits, savedRateLimits) ||
    !deepEqual(retryConfigs, savedRetryConfigs) ||
    !deepEqual(accounts, savedAccounts)

  const handleTabClick = (tab: PrimaryTab) => {
    if (isDirty && tab !== primaryTab) {
      setPendingTab(tab)
      setShowUnsaved(true)
    } else {
      setPrimaryTab(tab)
    }
  }

  const handleDiscard = () => {
    setChannels(savedChannels)
    setRateLimits(savedRateLimits)
    setRetryConfigs(savedRetryConfigs)
    setAccounts(savedAccounts)
    setShowUnsaved(false)
    if (pendingTab) { setPrimaryTab(pendingTab); setPendingTab(null) }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // Rate limits — save changed ones by channel
      const rlChanged = rateLimits.filter(rl => {
        const saved = savedRateLimits.find(s => s.channel === rl.channel)
        return !deepEqual(rl, saved)
      })
      await Promise.all(
        rlChanged.map(rl =>
          updateRateLimit(rl.channel, {
            is_enabled: rl.enabled,
            max_requests: rl.limit,
            window_unit: 'message',
            queue_behavior: rl.queueBehavior,
            throttle_ms: rl.throttle_ms,
          })
        )
      )

      // Retry configs — save changed ones by channel
      const rcChanged = retryConfigs.filter(rc => {
        const saved = savedRetryConfigs.find(s => s.channel === rc.channel)
        return !deepEqual(rc, saved)
      })
      await Promise.all(
        rcChanged.map(rc =>
          updateRetryConfig(rc.channel, {
            enabled: rc.enabled,
            max_retries: rc.maxAttempts,
            initial_delay_seconds: rc.initialDelay,
            final_action: FE_TO_DB_FINAL[rc.finalAction] as RetryConfigAPI['final_action'],
          })
        )
      )

      // Channel configs — save changed ones by channel
      const ccChanged = channels.filter(ch => {
        const saved = savedChannels.find(s => s.channel === ch.channel)
        return !deepEqual(ch, saved)
      })
      await Promise.all(
        ccChanged.map(ch =>
          updateChannelConfig(ch.channel, {
            enabled: ch.enabled,
            capabilities: ch.capabilities,
          })
        )
      )

      // Accounts — diff-based: create/update/delete
      const savedIds = new Set(savedAccounts.map(a => a.id))
      const currentIds = new Set(accounts.map(a => a.id))

      const toDelete = savedAccounts.filter(a => !currentIds.has(a.id))
      const toCreate = accounts.filter(a => !savedIds.has(a.id))
      const toUpdate = accounts.filter(a => {
        const saved = savedAccounts.find(s => s.id === a.id)
        return saved && !deepEqual(a, saved)
      })

      await Promise.all([
        ...toDelete.map(a => deleteAccount(a.id)),
        ...toCreate.map(a => createAccount({
          channel: a.channel,
          name: a.name,
          is_default: a.isDefault,
          enabled: a.enabled,
          config: a.config,
        })),
        ...toUpdate.map(a => updateAccount(a.id, {
          name: a.name,
          is_default: a.isDefault,
          enabled: a.enabled,
          config: a.config,
        })),
      ])

      // Reload accounts to get server-assigned UUIDs for newly created ones
      const freshAccounts = await fetchAccounts()
      const freshFE = freshAccounts.map(apiToFEAccount)

      setSavedChannels(channels)
      setSavedRateLimits(rateLimits)
      setSavedRetryConfigs(retryConfigs)
      setAccounts(freshFE)
      setSavedAccounts(freshFE)
      setShowUnsaved(false)
      if (pendingTab) { setPrimaryTab(pendingTab); setPendingTab(null) }
      toast.success('Changes saved successfully')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="space-y-6 pb-20"
      >
        {/* Page header */}
        <motion.div variants={staggerItem}>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Delivery Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure how messages are processed, throttled, and retried across communication channels.
          </p>
        </motion.div>

        {/* Primary tabs */}
        <motion.div variants={staggerItem} className="border-b border-border">
          <div role="tablist" aria-label="Delivery configuration sections" className="flex overflow-x-auto">
            {(['channels', 'rate-limits', 'retry', 'accounts'] as PrimaryTab[]).map(tab => {
              const isActive = primaryTab === tab
              return (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabClick(tab)}
                  className={cn(
                    'flex items-center justify-center px-5 py-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0',
                    isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span className={cn('text-sm', isActive ? 'font-semibold' : 'font-medium')}>
                    {TAB_LABELS[tab]}
                  </span>
                </button>
              )
            })}
          </div>
        </motion.div>

        {/* Tab content */}
        <motion.div variants={staggerItem}>
          <AnimatePresence mode="wait">
            {primaryTab === 'channels' && (
              <motion.div key="channels" variants={slideUp} initial="initial" animate="enter" exit="exit">
                {isLoading
                  ? <ChannelManagementSkeleton />
                  : <ChannelManagement configs={channels} onChange={setChannels} />
                }
              </motion.div>
            )}

            {primaryTab === 'rate-limits' && (
              <motion.div key="rate-limits" variants={slideUp} initial="initial" animate="enter" exit="exit">
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-foreground">Rate Limit Configuration</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">Control message throughput and prevent provider throttling.</p>
                </div>
                {isLoading ? <RateLimitSkeleton /> : <RateLimitConfiguration configs={rateLimits} onChange={setRateLimits} />}
              </motion.div>
            )}

            {primaryTab === 'retry' && (
              <motion.div key="retry" variants={slideUp} initial="initial" animate="enter" exit="exit">
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-foreground">Retry Configuration</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">Define how failed deliveries are retried before being marked as permanently failed.</p>
                </div>
                {isLoading ? <RetryConfigSkeleton /> : <RetryConfiguration configs={retryConfigs} onChange={setRetryConfigs} />}
              </motion.div>
            )}

            {primaryTab === 'accounts' && (
              <motion.div key="accounts" variants={slideUp} initial="initial" animate="enter" exit="exit">
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-foreground">Account Management</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Manage multiple provider accounts per channel. Each template can be assigned a specific account for delivery.
                  </p>
                </div>
                {isLoading ? <AccountManagementSkeleton /> : <AccountManagement accounts={accounts} onChange={setAccounts} />}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Save bar — fixed bottom */}
      <div className="fixed bottom-0 left-0 lg:left-[240px] right-0 z-30 border-t border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-8 py-3 flex items-center justify-between">
          {isDirty ? (
            <>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-2 w-2 rounded-full bg-amber-500" />
                Unsaved changes
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleDiscard} disabled={isSaving}>
                  Discard
                </Button>
                <Button size="sm" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Saving...</>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground ml-auto">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              All changes saved
            </div>
          )}
        </div>
      </div>

      {/* Unsaved changes modal */}
      <Dialog open={showUnsaved} onOpenChange={open => { if (!open) setShowUnsaved(false) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Unsaved changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes in this configuration. What would you like to do?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => { setShowUnsaved(false); setPendingTab(null) }}>
              Keep Editing
            </Button>
            <Button variant="ghost" onClick={handleDiscard} className="text-destructive hover:text-destructive hover:bg-destructive/10">
              Discard Changes
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
