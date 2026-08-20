import { Skeleton } from '@/components/ui/skeleton'

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3 px-4 border-b border-border last:border-0">
          <Skeleton className="h-4 flex-1 max-w-[200px]" />
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-5 w-14 rounded-md" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-7 w-7 rounded" />
        </div>
      ))}
    </div>
  )
}

export function MetricCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}

export function EditorSkeleton() {
  return (
    <div className="flex gap-0 h-full">
      <div className="flex-1 p-4 space-y-2 border-r border-border">
        {Array.from({ length: 20 }).map((_, i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${60 + Math.random() * 40}%` }} />
        ))}
      </div>
      <div className="flex-1 bg-muted/30" />
    </div>
  )
}
