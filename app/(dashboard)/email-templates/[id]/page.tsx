import { EmailEditorPage } from '@/components/email-editor/EmailEditorPage'
import { WorkflowActions } from '@/components/templates/WorkflowActions'

export default async function EditEmailTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <WorkflowActions templateId={id} />
      <EmailEditorPage templateId={id} />
    </>
  )
}
