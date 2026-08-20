'use client'

import { motion } from 'framer-motion'
import { Mail, MessageCircle, Smartphone, LayoutTemplate } from 'lucide-react'
import { MetricCard } from '@/components/dashboard/MetricCard'
import { TemplateDistributionChart } from '@/components/dashboard/TemplateDistributionChart'
import { RecentTemplatesTable } from '@/components/dashboard/RecentTemplatesTable'
import { useTemplates } from '@/lib/store/TemplateContext'
import { staggerContainer } from '@/lib/animations'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardPage() {
  const { state, allTemplates } = useTemplates()
  const emailCount = state.emailTemplates.length
  const waCount = state.whatsappTemplates.length
  const smsCount = state.smsTemplates.length
  const total = emailCount + waCount + smsCount

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{getGreeting()}, Admin.</h1>
        <p className="text-muted-foreground mt-1">Manage and monitor your communication templates from one place.</p>
      </div>

      {/* Metrics */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <MetricCard label="Total Templates" value={total} trend={12} icon={LayoutTemplate} />
        <MetricCard label="Email Templates" value={emailCount} trend={8} icon={Mail} iconColor="text-violet-600" iconBg="bg-violet-50 dark:bg-violet-900/20" />
        <MetricCard label="WhatsApp Templates" value={waCount} trend={5} icon={MessageCircle} iconColor="text-green-600" iconBg="bg-green-50 dark:bg-green-900/20" />
        <MetricCard label="SMS Templates" value={smsCount} trend={-2} icon={Smartphone} iconColor="text-blue-600" iconBg="bg-blue-50 dark:bg-blue-900/20" />
      </motion.div>

      {/* Overview section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-base font-semibold mb-1">Template Distribution</h2>
          <p className="text-xs text-muted-foreground mb-4">Across all channels</p>
          <TemplateDistributionChart email={emailCount} whatsapp={waCount} sms={smsCount} />
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Recent Templates</h2>
              <p className="text-xs text-muted-foreground">Latest activity across all channels</p>
            </div>
          </div>
          <RecentTemplatesTable templates={allTemplates.slice(0, 5)} />
        </div>
      </div>
    </div>
  )
}
