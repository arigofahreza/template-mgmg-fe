import { cn } from '@/lib/utils'

type Status = 'draft' | 'pending' | 'approved' | 'rejected'

const CONFIG: Record<Status, { label: string; className: string }> = {
  draft:    { label: 'Draft',    className: 'bg-muted text-muted-foreground' },
  pending:  { label: 'Pending',  className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50' },
  approved: { label: 'Approved', className: 'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800/50' },
  rejected: { label: 'Rejected', className: 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50' },
}

export function StatusBadge({ status }: { status: Status }) {
  const cfg = CONFIG[status] ?? CONFIG.draft
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', cfg.className)}>
      {cfg.label}
    </span>
  )
}
