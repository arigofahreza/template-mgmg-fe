import { SMSEditorPage } from '@/components/sms-editor/SMSEditorPage'
import { WorkflowActions } from '@/components/templates/WorkflowActions'

export default async function EditSMSPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <WorkflowActions templateId={id} />
      <SMSEditorPage templateId={id} />
    </>
  )
}
