'use client'

import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'
import { TemplatesState, TemplatesAction, EmailTemplate, WhatsAppTemplate, SMSTemplate } from './types'
import { mockEmailTemplates } from '@/lib/mock-data/email-templates'
import { mockWhatsAppTemplates } from '@/lib/mock-data/whatsapp-templates'
import { mockSMSTemplates } from '@/lib/mock-data/sms-templates'

const STORAGE_KEY = 'template-mgmt-state'

const initialState: TemplatesState = {
  emailTemplates: mockEmailTemplates,
  whatsappTemplates: mockWhatsAppTemplates,
  smsTemplates: mockSMSTemplates,
}

function loadFromStorage(): TemplatesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return initialState
}

function saveToStorage(state: TemplatesState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

function reducer(state: TemplatesState, action: TemplatesAction): TemplatesState {
  switch (action.type) {
    case 'LOAD_STATE': return action.payload
    case 'ADD_EMAIL': return { ...state, emailTemplates: [action.payload, ...state.emailTemplates] }
    case 'UPDATE_EMAIL': return { ...state, emailTemplates: state.emailTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_EMAIL': return { ...state, emailTemplates: state.emailTemplates.filter(t => t.id !== action.payload) }
    case 'ADD_WHATSAPP': return { ...state, whatsappTemplates: [action.payload, ...state.whatsappTemplates] }
    case 'UPDATE_WHATSAPP': return { ...state, whatsappTemplates: state.whatsappTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_WHATSAPP': return { ...state, whatsappTemplates: state.whatsappTemplates.filter(t => t.id !== action.payload) }
    case 'ADD_SMS': return { ...state, smsTemplates: [action.payload, ...state.smsTemplates] }
    case 'UPDATE_SMS': return { ...state, smsTemplates: state.smsTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_SMS': return { ...state, smsTemplates: state.smsTemplates.filter(t => t.id !== action.payload) }
    default: return state
  }
}

interface TemplateContextValue {
  state: TemplatesState
  dispatch: React.Dispatch<TemplatesAction>
  allTemplates: (EmailTemplate | WhatsAppTemplate | SMSTemplate)[]
}

const TemplateContext = createContext<TemplateContextValue | null>(null)

export function TemplateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    dispatch({ type: 'LOAD_STATE', payload: loadFromStorage() })
  }, [])

  useEffect(() => {
    saveToStorage(state)
  }, [state])

  const allTemplates = [
    ...state.emailTemplates,
    ...state.whatsappTemplates,
    ...state.smsTemplates,
  ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  return (
    <TemplateContext.Provider value={{ state, dispatch, allTemplates }}>
      {children}
    </TemplateContext.Provider>
  )
}

export function useTemplates() {
  const ctx = useContext(TemplateContext)
  if (!ctx) throw new Error('useTemplates must be used inside TemplateProvider')
  return ctx
}
