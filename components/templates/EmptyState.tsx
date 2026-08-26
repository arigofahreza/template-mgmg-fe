'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { slideUp } from '@/lib/animations'
import { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  createHref?: string
  createLabel?: string
}

export function EmptyState({ icon: Icon, title, description, createHref, createLabel }: EmptyStateProps) {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="enter"
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-4">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">{description}</p>
      {createHref && createLabel && (
        <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
          <Link href={createHref}>
            <Plus className="h-4 w-4" />
            {createLabel}
          </Link>
        </Button>
      )}
    </motion.div>
  )
}
