import { EmailEditorPage } from '@/components/email-editor/EmailEditorPage'

export default async function EditEmailTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <EmailEditorPage templateId={id} />
}
