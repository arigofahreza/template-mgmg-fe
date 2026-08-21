'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

interface LogPaginationProps {
  total: number
  page: number
  onPageChange: (p: number) => void
}

export function LogPagination({ total, page, onPageChange }: LogPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const start = (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, total)

  if (total === 0) return null

  const pageNumbers: number[] = []
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) {
    pageNumbers.push(i)
  }

  return (
    <div className="flex items-center justify-between py-3">
      <p className="text-xs text-muted-foreground">
        Showing {start}–{end} of {total.toLocaleString()}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
        >
          ‹ Previous
        </Button>
        {pageNumbers.map((n) => (
          <Button
            key={n}
            variant={n === page ? 'default' : 'ghost'}
            size="sm"
            className={cn('h-7 w-7 text-xs p-0', n === page && 'bg-primary text-primary-foreground')}
            onClick={() => onPageChange(n)}
          >
            {n}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
        >
          Next ›
        </Button>
      </div>
    </div>
  )
}

export { PAGE_SIZE }
