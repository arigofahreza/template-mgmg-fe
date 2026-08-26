import { TemplateChannel } from '@/lib/store/types'
import { cn } from '@/lib/utils'

const styles: Record<TemplateChannel, string> = {
  email: 'bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-primary/80 dark:border-primary/30',
  whatsapp: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
  sms: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
}
const labels: Record<TemplateChannel, string> = {
  email: 'EMAIL', whatsapp: 'WHATSAPP', sms: 'SMS',
}

export function ChannelBadge({ channel }: { channel: TemplateChannel }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider border', styles[channel])}>
      {labels[channel]}
    </span>
  )
}
