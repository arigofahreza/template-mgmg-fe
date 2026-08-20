export type TemplateStatus = 'active' | 'draft' | 'archived'
export type TemplateChannel = 'email' | 'whatsapp' | 'sms'

export interface BaseTemplate {
  id: string
  name: string
  status: TemplateStatus
  channel: TemplateChannel
  createdAt: string
  updatedAt: string
  tags?: string[]
}

export interface EmailTemplate extends BaseTemplate {
  channel: 'email'
  subject: string
  htmlContent: string
  previewText?: string
  fromName?: string
  fromEmail?: string
}

export interface WhatsAppTemplate extends BaseTemplate {
  channel: 'whatsapp'
  category: 'marketing' | 'utility' | 'authentication'
  message: string
  variables: string[]
}

export interface SMSTemplate extends BaseTemplate {
  channel: 'sms'
  message: string
  characterCount: number
  segments: number
  variables: string[]
}

export type AnyTemplate = EmailTemplate | WhatsAppTemplate | SMSTemplate

export interface TemplatesState {
  emailTemplates: EmailTemplate[]
  whatsappTemplates: WhatsAppTemplate[]
  smsTemplates: SMSTemplate[]
}

export type TemplatesAction =
  | { type: 'ADD_EMAIL'; payload: EmailTemplate }
  | { type: 'UPDATE_EMAIL'; payload: EmailTemplate }
  | { type: 'DELETE_EMAIL'; payload: string }
  | { type: 'ADD_WHATSAPP'; payload: WhatsAppTemplate }
  | { type: 'UPDATE_WHATSAPP'; payload: WhatsAppTemplate }
  | { type: 'DELETE_WHATSAPP'; payload: string }
  | { type: 'ADD_SMS'; payload: SMSTemplate }
  | { type: 'UPDATE_SMS'; payload: SMSTemplate }
  | { type: 'DELETE_SMS'; payload: string }
  | { type: 'LOAD_STATE'; payload: TemplatesState }
