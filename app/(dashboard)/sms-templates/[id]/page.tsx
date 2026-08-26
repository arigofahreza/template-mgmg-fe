import { SMSEditorPage } from '@/components/sms-editor/SMSEditorPage'

export default async function EditSMSPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <SMSEditorPage templateId={id} />
}
