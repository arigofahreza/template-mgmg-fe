'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { modalVariants } from '@/lib/animations'

interface DeleteConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateName: string
  onConfirm: () => void
  isLoading?: boolean
}

export function DeleteConfirmModal({ open, onOpenChange, templateName, onConfirm, isLoading }: DeleteConfirmModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <Trash2 className="h-5 w-5 text-destructive" />
          </div>
          <DialogTitle className="text-center">Delete template?</DialogTitle>
          <DialogDescription className="text-center">
            <strong className="text-foreground">"{templateName}"</strong> will be permanently deleted. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:flex-row gap-2 mt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="destructive" className="flex-1 gap-2" onClick={onConfirm} disabled={isLoading}>
            {isLoading ? (
              <span className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete Template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
