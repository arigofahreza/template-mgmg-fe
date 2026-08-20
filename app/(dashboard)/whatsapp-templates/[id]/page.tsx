import { WhatsAppEditorPage } from '@/components/whatsapp-editor/WhatsAppEditorPage'

export default async function EditWAPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WhatsAppEditorPage templateId={id} />
}
