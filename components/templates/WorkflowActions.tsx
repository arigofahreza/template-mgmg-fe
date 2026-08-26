'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRole } from '@/hooks/useRole'
import { apiClient } from '@/lib/api-client'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

interface TemplateStatus {
  id: string
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  name: string
}

export function WorkflowActions({ templateId }: { templateId: string }) {
  const { isMaker, isChecker } = useRole()
  const [template, setTemplate] = useState<TemplateStatus | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const refresh = useCallback(() =>
    apiClient.get<TemplateStatus>(`/api/v1/templates/${templateId}`)
      .then(setTemplate)
      .catch(() => {}),
  [templateId])

  useEffect(() => { refresh() }, [refresh])

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      await apiClient.post(`/api/v1/templates/${templateId}/submit`, {})
      toast.success('Template submitted for review')
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit')
    } finally { setIsLoading(false) }
  }

  const handleApprove = async () => {
    setIsLoading(true)
    try {
      await apiClient.post(`/api/v1/templates/${templateId}/approve`, {})
      toast.success('Template approved')
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve')
    } finally { setIsLoading(false) }
  }

  const handleReject = async () => {
    setIsLoading(true)
    try {
      await apiClient.post(`/api/v1/templates/${templateId}/reject`, { note: rejectNote })
      toast.success('Template rejected')
      setShowRejectDialog(false)
      setRejectNote('')
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject')
    } finally { setIsLoading(false) }
  }

  if (!template) return null

  return (
    <>
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
        <StatusBadge status={template.status} />

        {isMaker && template.status === 'draft' && (
          <Button size="sm" onClick={handleSubmit} disabled={isLoading}>
            Submit for Review
          </Button>
        )}

        {isChecker && template.status === 'pending' && (
          <>
            <Button size="sm" onClick={handleApprove} disabled={isLoading}
                    className="bg-green-600 hover:bg-green-700 text-white">
              Approve
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setShowRejectDialog(true)} disabled={isLoading}>
              Reject
            </Button>
          </>
        )}
      </div>

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject Template</DialogTitle>
            <DialogDescription>Provide a reason for rejection (optional).</DialogDescription>
          </DialogHeader>
          <Input
            value={rejectNote}
            onChange={e => setRejectNote(e.target.value)}
            placeholder="Reason for rejection..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={isLoading}>
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
