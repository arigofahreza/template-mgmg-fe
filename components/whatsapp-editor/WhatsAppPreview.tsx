'use client'

import { Check } from 'lucide-react'
import { replaceVariables } from '@/lib/sms-utils'

interface WhatsAppPreviewProps {
  message: string
  contactName?: string
  timestamp?: string
}

function formatMessage(message: string) {
  return message
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(/\n/g, '<br />')
}

export function WhatsAppPreview({ message, contactName = 'Business', timestamp }: WhatsAppPreviewProps) {
  const now = new Date()
  const time = timestamp ?? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })

  const previewMessage = replaceVariables(message, {
    name: 'John', order_id: '#ORD-1234', amount: '$99.00',
    delivery_date: 'Mar 15', company: 'TemplateHub',
    otp: '123456', minutes: '5', items: '2 items',
  })

  return (
    <div className="flex items-center justify-center h-full p-6">
      {/* Phone frame */}
      <div className="relative w-[300px]">
        {/* Phone border */}
        <div className="bg-[#1a1a2e] rounded-[40px] p-2.5 shadow-2xl">
          {/* Screen */}
          <div className="rounded-[32px] overflow-hidden bg-[#e5ddd5] dark:bg-[#2a2a2a]" style={{ height: '580px' }}>
            {/* Status bar */}
            <div className="flex items-center justify-between px-5 py-2 bg-[#075e54] text-white text-[10px]">
              <span>9:41</span>
              <div className="flex gap-1">
                <span>▮▮▮▮</span>
                <span>WiFi</span>
              </div>
            </div>

            {/* Chat header */}
            <div className="flex items-center gap-2.5 px-3 py-2 bg-[#075e54]">
              <div className="h-8 w-8 rounded-full bg-[#128c7e] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {contactName.charAt(0)}
              </div>
              <div>
                <p className="text-white text-xs font-semibold leading-none">{contactName}</p>
                <p className="text-[#b2dfdb] text-[10px] mt-0.5">online</p>
              </div>
            </div>

            {/* Chat background pattern */}
            <div className="relative flex-1 overflow-y-auto px-3 py-3" style={{ height: '440px', background: '#e5ddd5 url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23c4c4c4\' fill-opacity=\'0.15\'%3E%3Cpath d=\'M10 0L0 10L10 20L20 10z\'/%3E%3C/g%3E%3C/svg%3E")' }}>
              {/* Message bubble */}
              <div className="flex justify-end">
                <div className="relative max-w-[220px]">
                  <div className="bg-[#dcf8c6] rounded-lg rounded-tr-none px-3 py-2 shadow-sm">
                    <p
                      className="text-[#1a1a1a] text-xs leading-relaxed break-words"
                      dangerouslySetInnerHTML={{ __html: formatMessage(previewMessage) || 'Your message will appear here...' }}
                    />
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="text-[#7c9e87] text-[9px]">{time}</span>
                      <Check className="h-2.5 w-2.5 text-[#4fc3f7]" />
                      <Check className="h-2.5 w-2.5 text-[#4fc3f7] -ml-1.5" />
                    </div>
                  </div>
                  {/* Tail */}
                  <div className="absolute top-0 right-[-6px] w-0 h-0" style={{ borderLeft: '6px solid #dcf8c6', borderBottom: '6px solid transparent' }} />
                </div>
              </div>
            </div>

            {/* Input bar */}
            <div className="flex items-center gap-2 px-2 py-1.5 bg-[#f0f0f0] border-t border-[#d8d8d8]">
              <div className="flex-1 bg-white rounded-full px-3 py-1.5">
                <p className="text-[10px] text-[#999]">Type a message</p>
              </div>
              <div className="h-7 w-7 rounded-full bg-[#075e54] flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs">&#x27A4;</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
