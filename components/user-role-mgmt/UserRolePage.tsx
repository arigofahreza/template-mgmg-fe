'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Users, Shield, Trash2 } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { adminApi } from '@/lib/api/admin'
import { SYSTEM_ROLES } from '@/lib/constants/module-defs'
import { PermissionMatrix } from './PermissionMatrix'
import { UserAssignmentTable } from './UserAssignmentTable'
import { useAuth } from '@/contexts/AuthContext'
import type { AdminUser, PolicyRule, CreateUserPayload } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

const EMPTY_USER: CreateUserPayload = { email: '', username: '', password: '', role: 'maker' }

export function UserRolePage() {
  const { role: currentUserRole } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [roles, setRoles] = useState<string[]>([])
  const [policies, setPolicies] = useState<PolicyRule[]>([])
  const [loading, setLoading] = useState(true)

  const [newUserOpen, setNewUserOpen] = useState(false)
  const [newUserForm, setNewUserForm] = useState<CreateUserPayload>(EMPTY_USER)
  const [savingUser, setSavingUser] = useState(false)

  const [newRoleOpen, setNewRoleOpen] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [savingRole, setSavingRole] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      adminApi.listUsers(),
      adminApi.listRoles(),
      adminApi.listPolicies(),
    ]).then(([u, r, p]) => {
      if (cancelled) return
      setUsers(u)
      setRoles(r)
      setPolicies(p)
      setLoading(false)
    }).catch(() => { if (!cancelled) { setLoading(false); toast.error('Failed to load data') } })
    return () => { cancelled = true }
  }, [])

  const handleCreateUser = async () => {
    setSavingUser(true)
    try {
      const created = await adminApi.createUser(newUserForm)
      setUsers(prev => [...prev, created])
      toast.success(`User "${created.username}" created`)
      setNewUserOpen(false)
      setNewUserForm(EMPTY_USER)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create user')
    } finally {
      setSavingUser(false)
    }
  }

  const handleCreateRole = async () => {
    const trimmed = newRoleName.trim()
    if (!trimmed) return
    setSavingRole(true)
    try {
      await adminApi.createRole(trimmed)
      setRoles(prev => [...prev, trimmed])
      toast.success(`Role "${trimmed}" created`)
      setNewRoleName('')
      setNewRoleOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to create role')
    } finally {
      setSavingRole(false)
    }
  }

  const handleDeleteRole = async (name: string) => {
    if (!confirm(`Delete role "${name}"? All its permissions will be removed.`)) return
    try {
      await adminApi.deleteRole(name)
      setRoles(prev => prev.filter(r => r !== name))
      setPolicies(prev => prev.filter(p => p.role !== name))
      toast.success(`Role "${name}" deleted`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete role')
    }
  }

  if (!currentUserRole) return null

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-6">
      {/* Header */}
      <motion.div variants={staggerItem} className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">User & Role Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage users, roles, and Casbin permission policies.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setNewRoleOpen(true)} className="gap-2 h-9">
            <Plus className="h-4 w-4" /> Add Role
          </Button>
          <Button onClick={() => setNewUserOpen(true)} className="gap-2 h-9">
            <Plus className="h-4 w-4" /> Add User
          </Button>
        </div>
      </motion.div>

      <motion.div variants={staggerItem}>
        <Tabs defaultValue="permissions">
          <TabsList className="h-9">
            <TabsTrigger value="permissions" className="text-xs gap-1.5">
              <Shield className="h-3.5 w-3.5" /> Role & Permissions
            </TabsTrigger>
            <TabsTrigger value="users" className="text-xs gap-1.5">
              <Users className="h-3.5 w-3.5" /> User Assignment
            </TabsTrigger>
          </TabsList>

          {/* Role & Permissions tab */}
          <TabsContent value="permissions" className="mt-6 space-y-6">
            {/* Role management strip */}
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Roles</span>
                <div className="flex flex-wrap gap-2">
                  {roles.map(r => (
                    <div key={r} className="flex items-center gap-1.5 bg-muted/50 rounded-md px-2 py-1">
                      <span className={cn(
                        'text-xs font-medium',
                        SYSTEM_ROLES.includes(r) ? 'text-primary' : 'text-foreground'
                      )}>
                        {r}
                      </span>
                      {SYSTEM_ROLES.includes(r) && (
                        <span className="text-[9px] text-muted-foreground border border-border rounded px-1">system</span>
                      )}
                      {!SYSTEM_ROLES.includes(r) && (
                        <button
                          onClick={() => handleDeleteRole(r)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          aria-label={`Delete role ${r}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <PermissionMatrix
              policies={policies}
              roles={roles}
              currentUserRole={currentUserRole}
              onPoliciesChange={setPolicies}
            />
          </TabsContent>

          {/* User Assignment tab */}
          <TabsContent value="users" className="mt-6">
            <UserAssignmentTable
              users={users}
              roles={roles}
              onUsersChange={setUsers}
            />
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Add Role Dialog */}
      <Dialog open={newRoleOpen} onOpenChange={open => { setNewRoleOpen(open); if (!open) setNewRoleName('') }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add New Role</DialogTitle>
          </DialogHeader>
          <div className="space-y-1 py-2">
            <label className="text-xs font-medium text-muted-foreground">Role name</label>
            <Input
              value={newRoleName}
              onChange={e => setNewRoleName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreateRole()}
              placeholder="e.g. auditor"
              className="h-8 text-sm"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewRoleOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCreateRole}
              disabled={savingRole || !newRoleName.trim()}
            >
              {savingRole ? 'Creating...' : 'Create Role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create User Dialog */}
      <Dialog open={newUserOpen} onOpenChange={setNewUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {(['email', 'username', 'password'] as const).map(field => (
              <div key={field} className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground capitalize">{field}</label>
                <Input
                  type={field === 'password' ? 'password' : 'text'}
                  value={newUserForm[field]}
                  onChange={e => setNewUserForm(prev => ({ ...prev, [field]: e.target.value }))}
                  className="h-8 text-sm"
                />
              </div>
            ))}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <Select
                value={newUserForm.role}
                onValueChange={v => setNewUserForm(prev => ({ ...prev, role: v }))}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roles.map(r => <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewUserOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCreateUser}
              disabled={savingUser || !newUserForm.email || !newUserForm.username || !newUserForm.password}
            >
              {savingUser ? 'Creating...' : 'Create User'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
