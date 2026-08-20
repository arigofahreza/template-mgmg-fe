'use client'

import Link from 'next/link'
import { AnyTemplate } from '@/lib/store/types'
import { StatusBadge } from '@/components/templates/StatusBadge'
import { ChannelBadge } from '@/components/templates/ChannelBadge'
import { formatRelativeDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ExternalLink } from 'lucide-react'

interface RecentTemplatesTableProps {
  templates: AnyTemplate[]
}

function getEditHref(template: AnyTemplate) {
  return `/${template.channel === 'email' ? 'email' : template.channel === 'whatsapp' ? 'whatsapp' : 'sms'}-templates/${template.id}`
}

export function RecentTemplatesTable({ templates }: RecentTemplatesTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Channel</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Updated</th>
            <th className="py-3 px-4"></th>
          </tr>
        </thead>
        <tbody>
          {templates.map((template) => (
            <tr key={template.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors group">
              <td className="py-3 px-4 font-medium text-foreground">{template.name}</td>
              <td className="py-3 px-4"><ChannelBadge channel={template.channel} /></td>
              <td className="py-3 px-4"><StatusBadge status={template.status} /></td>
              <td className="py-3 px-4 text-muted-foreground">{formatRelativeDate(template.updatedAt)}</td>
              <td className="py-3 px-4">
                <Button variant="ghost" size="sm" className="h-7 opacity-0 group-hover:opacity-100 transition-opacity" asChild>
                  <Link href={getEditHref(template)}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
