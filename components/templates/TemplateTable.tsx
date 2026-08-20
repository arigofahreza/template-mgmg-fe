'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { MoreHorizontal, Pencil, Copy, Trash2, Archive, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusBadge } from './StatusBadge'
import { ChannelBadge } from './ChannelBadge'
import { DeleteConfirmModal } from './DeleteConfirmModal'
import { AnyTemplate, TemplateChannel } from '@/lib/store/types'
import { formatRelativeDate } from '@/lib/utils'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'

interface TemplateTableProps {
  templates: AnyTemplate[]
  channel: TemplateChannel
  onDelete: (id: string) => void
  onDuplicate: (template: AnyTemplate) => void
  onArchive: (id: string) => void
  editBasePath: string
}

export function TemplateTable({ templates, channel, onDelete, onDuplicate, onArchive, editBasePath }: TemplateTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<AnyTemplate | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    await new Promise(r => setTimeout(r, 600))
    onDelete(deleteTarget.id)
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  if (templates.length === 0) return null

  return (
    <>
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</th>
                {channel === 'email' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Subject</th>}
                {channel === 'whatsapp' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</th>}
                {channel === 'sms' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Chars / Segments</th>}
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Updated</th>
                <th className="py-3 px-4 w-12"></th>
              </tr>
            </thead>
            <motion.tbody variants={staggerContainer} initial="initial" animate="enter">
              {templates.map((template) => (
                <motion.tr
                  key={template.id}
                  variants={staggerItem}
                  className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <ChannelBadge channel={template.channel} />
                      <span className="font-medium text-foreground">{template.name}</span>
                    </div>
                  </td>
                  {channel === 'email' && (
                    <td className="py-3.5 px-4 text-muted-foreground max-w-[200px] truncate">
                      {'subject' in template ? template.subject : '—'}
                    </td>
                  )}
                  {channel === 'whatsapp' && (
                    <td className="py-3.5 px-4">
                      {'category' in template && (
                        <span className="text-xs font-medium text-muted-foreground capitalize">{template.category}</span>
                      )}
                    </td>
                  )}
                  {channel === 'sms' && (
                    <td className="py-3.5 px-4 text-muted-foreground text-xs font-mono">
                      {'characterCount' in template ? `${template.characterCount} / ${template.segments}` : '—'}
                    </td>
                  )}
                  <td className="py-3.5 px-4"><StatusBadge status={template.status} /></td>
                  <td className="py-3.5 px-4 text-muted-foreground text-sm">{formatRelativeDate(template.updatedAt)}</td>
                  <td className="py-3.5 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem asChild>
                          <Link href={`${editBasePath}/${template.id}`} className="gap-2">
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDuplicate(template)} className="gap-2">
                          <Copy className="h-3.5 w-3.5" /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onArchive(template.id)} className="gap-2">
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(template)}
                          className="gap-2 text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      </div>

      <DeleteConfirmModal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        templateName={deleteTarget?.name ?? ''}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </>
  )
}
