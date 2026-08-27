'use client'

import { useState } from 'react'
import { Pencil, UserX, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { adminApi } from '@/lib/api/admin'
import { SYSTEM_ROLES } from '@/lib/constants/module-defs'
import type { AdminUser } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

interface Props {
  users: AdminUser[]
  roles: string[]
  onUsersChange: (updated: AdminUser[]) => void
}

export function UserAssignmentTable({ users, roles, onUsersChange }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editRole, setEditRole] = useState<string>('')
  const [saving, setSaving] = useState(false)

  const startEdit = (user: AdminUser) => {
    setEditingId(user.id)
    setEditRole(user.role)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditRole('')
  }

  const saveEdit = async (user: AdminUser) => {
    if (editRole === user.role) {
      cancelEdit()
      return
    }
    setSaving(true)
    try {
      const updated = await adminApi.updateUser(user.id, { role: editRole })
      onUsersChange(users.map(u => u.id === updated.id ? { ...u, role: updated.role } : u))
      toast.success(`Role updated to "${editRole}"`)
      setEditingId(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update role')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async (user: AdminUser) => {
    if (!confirm(`Deactivate user "${user.username}"? They will lose access immediately.`)) return
    try {
      await adminApi.deactivateUser(user.id)
      onUsersChange(users.map(u => u.id === user.id ? { ...u, is_active: false } : u))
      toast.success(`User "${user.username}" deactivated`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to deactivate')
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {['Username', 'Email', 'Role', 'Status', ''].map((h, i) => (
                <th key={i} className={cn(
                  'text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide',
                  i === 0 && 'pl-4',
                  i === 4 && 'pr-4 w-24'
                )}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : users.map(user => (
              <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                <td className="py-2.5 pl-4 px-3 text-xs font-semibold text-foreground">{user.username}</td>
                <td className="py-2.5 px-3 text-xs text-muted-foreground font-mono">{user.email}</td>
                <td className="py-2.5 px-3">
                  {editingId === user.id ? (
                    <Select value={editRole} onValueChange={setEditRole}>
                      <SelectTrigger className="h-7 text-xs w-32" disabled={saving}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map(r => (
                          <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className={cn(
                      'text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize',
                      SYSTEM_ROLES.includes(user.role)
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground'
                    )}>
                      {user.role}
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3">
                  <span className={cn(
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                    user.is_active
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  )}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-2.5 px-3 pr-4">
                  <div className="flex items-center gap-1 justify-end">
                    {editingId === user.id ? (
                      <>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0 text-green-600"
                          onClick={() => saveEdit(user)} disabled={saving}
                          aria-label="Save role change"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0"
                          onClick={cancelEdit} disabled={saving}
                          aria-label="Cancel edit"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0"
                          onClick={() => startEdit(user)} disabled={!user.is_active}
                          aria-label="Edit role"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => handleDeactivate(user)} disabled={!user.is_active}
                          aria-label="Deactivate user"
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
