'use client'

import { replaceVariables } from '@/lib/sms-utils'

interface SMSPreviewProps {
  message: string
  contactName?: string
}

export function SMSPreview({ message, contactName = 'Business' }: SMSPreviewProps) {
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
  const preview = replaceVariables(message, {
    company: 'TemplateHub', otp: '123456', minutes: '5',
    amount: '$99', due_date: 'Mar 15', name: 'John',
    ref_number: 'TXN-789', date: 'Mar 10', order_id: '#1234',
    link: 'https://example.com',
  })

  return (
    <div className="flex items-center justify-center h-full p-6">
      <div className="relative w-[280px]">
        <div className="bg-[#1a1a2e] rounded-[40px] p-2.5 shadow-2xl">
          <div className="rounded-[32px] overflow-hidden bg-[#f5f5f5] dark:bg-[#2a2a2a]" style={{ height: '560px' }}>
            {/* Status bar */}
            <div className="flex items-center justify-between px-5 py-2 bg-[#1a1a2e] text-white text-[10px]">
              <span>9:41</span>
              <div className="flex gap-1"><span>▮▮▮▮</span></div>
            </div>

            {/* Messages header */}
            <div className="flex items-center gap-2.5 px-3 py-2.5 bg-[#2196f3]">
              <div className="h-7 w-7 rounded-full bg-[#1565c0] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {contactName.charAt(0)}
              </div>
              <div>
                <p className="text-white text-xs font-semibold">{contactName}</p>
                <p className="text-blue-200 text-[10px]">SMS</p>
              </div>
            </div>

            {/* Chat */}
            <div className="px-3 py-4 space-y-3" style={{ background: '#f5f5f5' }}>
              <div className="flex justify-center">
                <span className="text-[10px] text-[#999] bg-[#e0e0e0] px-2 py-0.5 rounded-full">{now}</span>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[220px] bg-white rounded-lg rounded-tl-none px-3 py-2 shadow-sm border border-[#e0e0e0]">
                  <p className="text-[#1a1a1a] text-xs leading-relaxed break-words whitespace-pre-wrap">{preview || 'Your SMS message will appear here...'}</p>
                  <p className="text-[#999] text-[9px] mt-1 text-right">{now}</p>
                </div>
              </div>
            </div>

            {/* Input */}
            <div className="absolute bottom-4 left-3 right-3 flex items-center gap-2">
              <div className="flex-1 bg-white rounded-full px-3 py-1.5 border border-[#e0e0e0]">
                <p className="text-[10px] text-[#999]">Text Message</p>
              </div>
              <div className="h-7 w-7 rounded-full bg-[#2196f3] flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs">➤</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
