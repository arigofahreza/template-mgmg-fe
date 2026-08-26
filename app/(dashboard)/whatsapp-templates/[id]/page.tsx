import { WhatsAppEditorPage } from '@/components/whatsapp-editor/WhatsAppEditorPage'
import { WorkflowActions } from '@/components/templates/WorkflowActions'

export default async function EditWAPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <>
      <WorkflowActions templateId={id} />
      <WhatsAppEditorPage templateId={id} />
    </>
  )
}
