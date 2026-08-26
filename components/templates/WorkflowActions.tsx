'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRole } from '@/hooks/useRole'
import { apiClient } from '@/lib/api-client'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

interface TemplateStatus {
  id: string
  status: 'draft' | 'approved'
  name: string
}

export function WorkflowActions({ templateId }: { templateId: string }) {
  const { isMaker } = useRole()
  const [template, setTemplate] = useState<TemplateStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const refresh = useCallback(() =>
    apiClient.get<TemplateStatus>(`/api/v1/templates/${templateId}`)
      .then(setTemplate)
      .catch(() => {}),
  [templateId])

  useEffect(() => { refresh() }, [refresh])

  const handlePublish = async () => {
    setIsLoading(true)
    try {
      await apiClient.post(`/api/v1/templates/${templateId}/publish`, {})
      toast.success('Template published')
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish')
    } finally { setIsLoading(false) }
  }

  if (!template) return null

  return (
    <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
      <StatusBadge status={template.status} />

      {isMaker && template.status === 'draft' && (
        <Button size="sm" onClick={handlePublish} disabled={isLoading}>
          Publish
        </Button>
      )}
    </div>
  )
}
