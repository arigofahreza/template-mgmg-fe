'use client'

import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Skeleton } from '@/components/ui/skeleton'
import { TimelinePoint } from '@/lib/store/log-types'

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-popover border border-border rounded-md px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground mb-0.5">{label}</p>
      <p className="text-muted-foreground">{payload[0].value} events</p>
    </div>
  )
}

function CustomCursor({ x = 0, y = 0, width = 0, height = 0 }: { x?: number; y?: number; width?: number; height?: number }) {
  return <rect x={x} y={y} width={width} height={height} rx={2} style={{ fill: 'var(--primary)', opacity: 0.15 }} />
}

const SKELETON_HEIGHTS = [45, 72, 38, 85, 60, 28, 91, 55, 40, 78, 33, 67, 50, 82, 25, 70, 42, 88, 35, 65, 48, 79, 31, 57]

interface EventTimelineProps {
  points: TimelinePoint[]
  isLoading: boolean
}

export function EventTimeline({ points, isLoading }: EventTimelineProps) {
  const maxCount = Math.max(...points.map((p) => p.count), 1)

  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <h3 className="text-sm font-medium text-foreground mb-3">Event Details</h3>
      {isLoading ? (
        <div className="flex items-end gap-1 h-[80px]">
          {Array.from({ length: 24 }).map((_, i) => (
            <Skeleton key={i} className="flex-1 rounded-sm" style={{ height: `${SKELETON_HEIGHTS[i % SKELETON_HEIGHTS.length]}%` }} />
          ))}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={80}>
          <BarChart data={points} barCategoryGap="20%" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <Tooltip content={<CustomTooltip />} cursor={<CustomCursor />} />
            <Bar dataKey="count" radius={[2, 2, 0, 0]}>
              {points.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  style={{
                    fill: 'var(--primary)',
                    opacity: entry.count > maxCount * 0.7 ? 1 : 0.4,
                  }}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
