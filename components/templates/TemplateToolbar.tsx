'use client'

import { Search, Filter, SlidersHorizontal, LayoutGrid, List } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { TemplateStatus } from '@/lib/store/types'
import { cn } from '@/lib/utils'

interface TemplateToolbarProps {
  search: string
  onSearchChange: (v: string) => void
  statusFilter: TemplateStatus | 'all'
  onStatusFilterChange: (v: TemplateStatus | 'all') => void
  sortBy: 'updatedAt' | 'name'
  onSortByChange: (v: 'updatedAt' | 'name') => void
  view: 'table' | 'grid'
  onViewChange: (v: 'table' | 'grid') => void
  count: number
}

export function TemplateToolbar({
  search, onSearchChange, statusFilter, onStatusFilterChange,
  sortBy, onSortByChange, view, onViewChange, count,
}: TemplateToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
      <div className="relative flex-1 max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 h-8 text-sm"
        />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <Select value={statusFilter} onValueChange={onStatusFilterChange as (v: string) => void}>
          <SelectTrigger className="h-8 w-32 text-xs">
            <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={onSortByChange as (v: string) => void}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updatedAt">Last Updated</SelectItem>
            <SelectItem value="name">Name</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center border border-border rounded-md overflow-hidden">
          <button
            onClick={() => onViewChange('table')}
            className={cn('h-8 w-8 flex items-center justify-center transition-colors', view === 'table' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            aria-label="Table view"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onViewChange('grid')}
            className={cn('h-8 w-8 flex items-center justify-center transition-colors', view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground sm:ml-auto">{count} template{count !== 1 ? 's' : ''}</p>
    </div>
  )
}
