'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Send, BadgePercent, Clock, AlertTriangle } from 'lucide-react'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { NotificationTrendChart } from '@/components/dashboard/NotificationTrendChart'
import { ChannelPerformanceChart } from '@/components/dashboard/ChannelPerformanceChart'
import { StatusDistributionChart } from '@/components/dashboard/StatusDistributionChart'
import { TopTemplatesChart } from '@/components/dashboard/TopTemplatesChart'
import { DeliveryBreakdownCard } from '@/components/dashboard/DeliveryBreakdownCard'
import { dashboardApi } from '@/lib/api/dashboard'
import { staggerContainer } from '@/lib/animations'
import type {
  DashboardOverview,
  TrendPoint,
  ChannelPerf,
  TopTemplate,
  StatusPoint,
} from '@/lib/types/dashboard'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Selamat pagi'
  if (h < 17) return 'Selamat siang'
  return 'Selamat malam'
}

const EMPTY_OVERVIEW: DashboardOverview = {
  total_sent: 0,
  total_delivered: 0,
  total_failed: 0,
  total_bounced: 0,
  delivery_rate: 0,
  email_total: 0,
  wa_total: 0,
  sms_total: 0,
  last_24h: 0,
  last_24h_delivered: 0,
}

export default function DashboardPage() {
  const [greeting] = useState(getGreeting)
  const [period, setPeriod] = useState<7 | 30 | 90>(7)

  const [overview, setOverview] = useState<DashboardOverview>(EMPTY_OVERVIEW)
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [channelPerf, setChannelPerf] = useState<ChannelPerf[]>([])
  const [topTemplates, setTopTemplates] = useState<TopTemplate[]>([])
  const [statusDist, setStatusDist] = useState<StatusPoint[]>([])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      dashboardApi.overview(),
      dashboardApi.channelPerformance(),
      dashboardApi.topTemplates(5),
      dashboardApi.statusDistribution(),
    ]).then(([ov, cp, tt, sd]) => {
      if (cancelled) return
      setOverview(ov)
      setChannelPerf(cp)
      setTopTemplates(tt)
      setStatusDist(sd)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    dashboardApi.trend(period).then(data => {
      if (!cancelled) setTrend(data)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [period])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{greeting}, Admin.</h1>
        <p className="text-muted-foreground mt-1 text-sm">Executive dashboard — notification delivery insights.</p>
      </div>

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <KpiCard
          label="Total Sent"
          value={overview.total_sent}
          icon={Send}
          iconColor="text-primary"
          iconBg="bg-primary/10 dark:bg-primary/20"
          subLabel="All time"
        />
        <KpiCard
          label="Delivery Rate"
          value={overview.delivery_rate}
          unit="%"
          icon={BadgePercent}
          iconColor="text-green-600"
          iconBg="bg-green-50 dark:bg-green-900/20"
          subLabel="Delivered / sent"
        />
        <KpiCard
          label="Last 24 Hours"
          value={overview.last_24h}
          icon={Clock}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-900/20"
          subLabel={`${overview.last_24h_delivered} delivered`}
        />
        <KpiCard
          label="Failed"
          value={overview.total_failed}
          icon={AlertTriangle}
          iconColor="text-red-500"
          iconBg="bg-red-50 dark:bg-red-900/20"
          subLabel={`+${overview.total_bounced} bounced`}
        />
      </motion.div>

      <motion.div variants={staggerContainer} initial="initial" animate="enter">
        <NotificationTrendChart data={trend} period={period} onPeriodChange={setPeriod} />
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <ChannelPerformanceChart data={channelPerf} />
        <StatusDistributionChart data={statusDist} />
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <TopTemplatesChart data={topTemplates} />
        <DeliveryBreakdownCard data={channelPerf} />
      </motion.div>
    </div>
  )
}
