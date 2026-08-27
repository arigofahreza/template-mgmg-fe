import { Skeleton } from '@/components/ui/skeleton'

function SkeletonRow({ cols = 5 }: { cols?: number }) {
  const widths = ['w-24', 'w-16', 'w-20', 'w-28', 'w-12']
  return (
    <tr className="border-b border-border last:border-0">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className={`px-5 py-3.5 ${i === cols - 1 ? 'text-right' : ''}`}>
          <Skeleton className={`h-4 ${widths[i % widths.length]} ${i === cols - 1 ? 'ml-auto' : ''}`} />
        </td>
      ))}
    </tr>
  )
}

function SkeletonChannelTabs() {
  return (
    <div className="flex gap-0 border-b border-border">
      {[80, 60, 56].map((w, i) => (
        <div key={i} className="px-4 py-2.5">
          <Skeleton className={`h-4 w-${w === 80 ? '20' : w === 60 ? '16' : '14'}`} />
        </div>
      ))}
    </div>
  )
}

export function ChannelManagementSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonChannelTabs />
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {/* header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-6 w-10 rounded-full" />
        </div>
        {/* capability rows */}
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-5 py-3.5 border-b border-border last:border-0">
            <div className="space-y-1.5 flex-1 pr-6">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-6 w-10 rounded-full flex-shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function RateLimitSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {['Channel', 'Status', 'Max Messages', 'Behavior', 'Delay (ms)', 'Actions'].map(h => (
              <th key={h} className="py-3 px-4 first:px-5 last:px-5 last:text-right text-left">
                <Skeleton className="h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonRow key={i} cols={6} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RetryConfigSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {['Channel', 'Retry', 'Attempts', 'Initial Delay', 'Final Action', 'Actions'].map(h => (
              <th key={h} className="py-3 px-4 first:px-5 last:px-5 last:text-right text-left">
                <Skeleton className="h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonRow key={i} cols={6} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AccountManagementSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonChannelTabs />
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {/* list header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-72" />
          </div>
          <Skeleton className="h-7 w-24 rounded-md" />
        </div>
        {/* account rows */}
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-5 py-3 border-b border-border last:border-0">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-7 w-16 rounded-md" />
              <Skeleton className="h-7 w-14 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
