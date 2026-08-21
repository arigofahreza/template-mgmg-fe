'use client'

import { motion } from 'framer-motion'
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { slideUp } from '@/lib/animations'

interface EmptyLogStateProps {
  onClearFilters: () => void
}

export function EmptyLogState({ onClearFilters }: EmptyLogStateProps) {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="enter"
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-4">
        <SearchX className="h-5 w-5 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-semibold text-foreground mb-1">No logs found</h3>
      <p className="text-xs text-muted-foreground max-w-xs mb-4">
        Try changing your filters or search query.
      </p>
      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={onClearFilters}>
        Clear filters
      </Button>
    </motion.div>
  )
}
