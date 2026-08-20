import { TemplateStatus } from '@/lib/store/types'
import { cn } from '@/lib/utils'

const styles: Record<TemplateStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  draft: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  archived: 'bg-zinc-50 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
}
const labels: Record<TemplateStatus, string> = {
  active: 'Active', draft: 'Draft', archived: 'Archived',
}

export function StatusBadge({ status }: { status: TemplateStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border', styles[status])}>
      <span className={cn('mr-1.5 h-1.5 w-1.5 rounded-full', {
        'bg-emerald-500': status === 'active',
        'bg-amber-500': status === 'draft',
        'bg-zinc-400': status === 'archived',
      })} />
      {labels[status]}
    </span>
  )
}
