import { cn } from '@/lib/utils'

interface PhoneMockupProps {
  channel: 'wa' | 'sms'
  children: React.ReactNode
  className?: string
}

export function PhoneMockup({ channel, children, className }: PhoneMockupProps) {
  const isWA = channel === 'wa'

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Outer shell */}
      <div className="relative w-[320px] rounded-[44px] border-[10px] border-foreground/25 bg-foreground/25 shadow-2xl flex flex-col overflow-hidden"
        style={{ height: '640px' }}>
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-foreground/25 rounded-b-2xl z-10" />

        {/* Screen */}
        <div className="flex-1 flex flex-col overflow-hidden rounded-[34px] bg-white dark:bg-zinc-900">
          {/* Status bar */}
          <div
            className={cn(
              'flex items-center justify-between px-5 pt-8 pb-2 flex-shrink-0',
              isWA ? 'bg-[#075E54]' : 'bg-gray-700 dark:bg-gray-800'
            )}
          >
            <span className="text-white text-[11px] font-semibold">9:41</span>
            <span className="text-white text-[11px] font-semibold">
              {isWA ? 'WhatsApp' : 'Messages'}
            </span>
            <span className="text-white text-[10px] opacity-70">●●●</span>
          </div>

          {/* Content area */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>

          {/* Home indicator */}
          <div className="h-6 flex items-center justify-center flex-shrink-0 bg-background">
            <div className="w-24 h-1 rounded-full bg-foreground/20" />
          </div>
        </div>
      </div>
    </div>
  )
}
