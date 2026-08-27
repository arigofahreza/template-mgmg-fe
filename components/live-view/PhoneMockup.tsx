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
      <div
        className="relative w-[320px] rounded-[44px] border-[10px] border-foreground/25 bg-foreground/25 shadow-2xl flex flex-col overflow-hidden"
        style={{ height: '640px' }}
      >
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-foreground/25 rounded-b-2xl z-10" />

        {/* Screen */}
        <div className="flex-1 flex flex-col overflow-hidden rounded-[34px] bg-white dark:bg-zinc-900">
          {/* System status bar — time + signal only, app header lives inside feeds */}
          <div
            className={cn(
              'flex items-center justify-between px-5 pt-8 pb-1 flex-shrink-0',
              isWA
                ? 'bg-[#075E54]'
                : 'bg-[#F2F2F7] dark:bg-zinc-800 border-b border-gray-200/50 dark:border-zinc-700'
            )}
          >
            <span className={cn('text-[10px] font-semibold', isWA ? 'text-white' : 'text-gray-900 dark:text-white')}>
              9:41
            </span>
            <div className={cn('flex items-center gap-1 text-[10px]', isWA ? 'text-white/80' : 'text-gray-600 dark:text-gray-300')}>
              <svg width="12" height="9" viewBox="0 0 12 9" fill="currentColor">
                <rect x="0" y="5" width="2" height="4" rx="0.5" />
                <rect x="3" y="3.5" width="2" height="5.5" rx="0.5" />
                <rect x="6" y="1.5" width="2" height="7.5" rx="0.5" />
                <rect x="9" y="0" width="2" height="9" rx="0.5" />
              </svg>
              <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
                <path d="M7 2.5C9.2 2.5 11.1 3.6 12.3 5.3L13.5 4C11.9 1.8 9.6 0.5 7 0.5C4.4 0.5 2.1 1.8 0.5 4L1.7 5.3C2.9 3.6 4.8 2.5 7 2.5Z" />
                <path d="M7 5.5C8.3 5.5 9.4 6.1 10.2 7L11.4 5.7C10.3 4.5 8.7 3.5 7 3.5C5.3 3.5 3.7 4.5 2.6 5.7L3.8 7C4.6 6.1 5.7 5.5 7 5.5Z" />
                <circle cx="7" cy="9" r="1" />
              </svg>
              <svg width="22" height="10" viewBox="0 0 22 10" fill="currentColor">
                <rect x="0" y="1" width="18" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none" />
                <rect x="1.5" y="2.5" width="13" height="5" rx="1" />
                <path d="M19.5 3.5C20.3 3.5 21 4.2 21 5C21 5.8 20.3 6.5 19.5 6.5V3.5Z" />
              </svg>
            </div>
          </div>

          {/* Content — conversation header + bubbles inside WAFeed/SMSFeed */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {children}
          </div>

          {/* Home indicator */}
          <div className={cn(
            'h-5 flex items-center justify-center flex-shrink-0',
            isWA ? 'bg-[#F0F0F0]' : 'bg-[#F2F2F7] dark:bg-zinc-800'
          )}>
            <div className="w-24 h-1 rounded-full bg-foreground/20" />
          </div>
        </div>
      </div>
    </div>
  )
}
