'use client'

import { useState, useEffect, useRef } from 'react'
import DOMPurify from 'dompurify'
import { Monitor, Tablet, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'

type DeviceWidth = 'desktop' | 'tablet' | 'mobile'

const DEVICE_WIDTHS: Record<DeviceWidth, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
}

interface EmailPreviewProps {
  html: string
  subject?: string
  fromName?: string
  fromEmail?: string
}

export function EmailPreview({ html, subject = 'Email Preview', fromName = 'Sender', fromEmail = 'noreply@example.com' }: EmailPreviewProps) {
  const [device, setDevice] = useState<DeviceWidth>('desktop')
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return
    const clean = typeof window !== 'undefined' ? DOMPurify.sanitize(html, { FORCE_BODY: false, ADD_TAGS: ['style', 'head', 'html', 'body'] }) : html
    const doc = iframe.contentDocument
    if (!doc) return
    doc.open()
    doc.write(clean)
    doc.close()
  }, [html])

  const devices = [
    { key: 'desktop' as DeviceWidth, icon: Monitor, label: 'Desktop' },
    { key: 'tablet' as DeviceWidth, icon: Tablet, label: 'Tablet' },
    { key: 'mobile' as DeviceWidth, icon: Smartphone, label: 'Mobile' },
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Preview header */}
      <div className="flex-shrink-0 border-b border-border bg-muted/30 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Preview</span>
          <div className="flex items-center gap-0.5 border border-border rounded-md overflow-hidden">
            {devices.map((d) => (
              <button
                key={d.key}
                onClick={() => setDevice(d.key)}
                aria-label={d.label}
                className={cn('h-6 w-8 flex items-center justify-center transition-colors', device === d.key ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                <d.icon className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
        {/* Email meta */}
        <div className="bg-background rounded-md border border-border p-3 space-y-1.5 text-xs">
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">From:</span><span className="text-foreground">{fromName} &lt;{fromEmail}&gt;</span></div>
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">To:</span><span className="text-muted-foreground">user@example.com</span></div>
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">Subject:</span><span className="font-medium text-foreground">{subject || '(no subject)'}</span></div>
        </div>
      </div>

      {/* Iframe container */}
      <div className="flex-1 overflow-auto bg-muted/20 p-4 flex justify-center">
        <div
          className="transition-all duration-300 bg-white shadow-sm rounded-lg overflow-hidden"
          style={{ width: DEVICE_WIDTHS[device], maxWidth: '100%', minHeight: '400px' }}
        >
          <iframe
            ref={iframeRef}
            title="Email preview"
            className="w-full h-full min-h-[400px] border-0"
            sandbox="allow-same-origin"
          />
        </div>
      </div>
    </div>
  )
}
