'use client'

import { useState, useMemo } from 'react'
import { Search, Shield } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { PermissionCell } from './PermissionCell'
import { adminApi } from '@/lib/api/admin'
import { MODULE_DEFS, SYSTEM_ROLES } from '@/lib/constants/module-defs'
import type { PolicyRule } from '@/lib/types/admin'
import { cn } from '@/lib/utils'

function policyKey(r: PolicyRule) {
  return `${r.role}||${r.path}||${r.method}`
}

interface Props {
  policies: PolicyRule[]
  roles: string[]
  currentUserRole: string
  onPoliciesChange: (updated: PolicyRule[]) => void
}

export function PermissionMatrix({ policies, roles, currentUserRole, onPoliciesChange }: Props) {
  const [search, setSearch] = useState('')
  // Track cells currently being toggled: key = `${role}||${permId}`
  const [pending, setPending] = useState<Set<string>>(new Set())

  const policySet = useMemo(() => new Set(policies.map(policyKey)), [policies])

  const isEnabled = (role: string, paths: { path: string; method: string }[]) =>
    paths.every(r => policySet.has(`${role}||${r.path}||${r.method}`))

  const isLocked = (role: string, permId: string) => {
    // Self-lockout: prevent removing admin access from current user's own role
    if (role !== currentUserRole) return false
    return permId.startsWith('admin:')
  }

  const filteredModules = useMemo(() =>
    MODULE_DEFS.filter(m => m.label.toLowerCase().includes(search.toLowerCase())),
    [search]
  )

  const handleToggle = async (role: string, permId: string, permRules: { path: string; method: string }[]) => {
    const rollbackSnapshot = policies
    const cellKey = `${role}||${permId}`
    if (pending.has(cellKey)) return

    const currently = isEnabled(role, permRules)
    const willEnable = !currently

    // Optimistic update
    let updated: PolicyRule[]
    if (willEnable) {
      const toAdd = permRules.map(r => ({ role, path: r.path, method: r.method }))
        .filter(r => !policySet.has(policyKey(r)))
      updated = [...policies, ...toAdd]
    } else {
      const removeKeys = new Set(permRules.map(r => `${role}||${r.path}||${r.method}`))
      updated = policies.filter(p => !removeKeys.has(policyKey(p)))
    }
    onPoliciesChange(updated)
    setPending(prev => new Set([...prev, cellKey]))

    try {
      if (willEnable) {
        await Promise.all(
          permRules
            .filter(r => !policySet.has(`${role}||${r.path}||${r.method}`))
            .map(r => adminApi.addPolicy({ role, path: r.path, method: r.method }))
        )
      } else {
        await Promise.all(
          permRules.map(r => adminApi.removePolicy({ role, path: r.path, method: r.method }))
        )
      }
    } catch (e) {
      // Rollback
      onPoliciesChange(rollbackSnapshot)
      toast.error(e instanceof Error ? e.message : 'Failed to update permission')
    } finally {
      setPending(prev => { const s = new Set(prev); s.delete(cellKey); return s })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter modules..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Columns = roles · Rows = permissions · Click cell to toggle
        </p>
      </div>

      <motion.div variants={staggerContainer} initial="initial" animate="enter" className="space-y-4">
        {filteredModules.map(mod => (
          <motion.div
            key={mod.id}
            variants={staggerItem}
            className="bg-card border border-border rounded-xl overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/20">
              <Shield className="h-4 w-4 text-primary flex-shrink-0" />
              <span className="text-sm font-semibold text-foreground">{mod.label}</span>
              {/* Role columns header */}
              <div className="ml-auto flex items-center gap-6">
                {roles.map(role => (
                  <div key={role} className="w-16 text-center">
                    <span className={cn(
                      'text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full',
                      SYSTEM_ROLES.includes(role)
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground'
                    )}>
                      {role}
                    </span>
                    {SYSTEM_ROLES.includes(role) && (
                      <p className="text-[9px] text-muted-foreground mt-0.5">system</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Permission rows */}
            {mod.permissions.map((perm, i) => (
              <div
                key={perm.id}
                className={cn(
                  'flex items-center px-4 py-2.5',
                  i % 2 === 0 ? 'bg-transparent' : 'bg-muted/10'
                )}
              >
                <span className="text-xs text-muted-foreground font-medium w-24 flex-shrink-0">
                  {perm.label}
                </span>
                <span className="text-[10px] text-muted-foreground/60 flex-1 truncate font-mono">
                  {perm.rules.map(r => `${r.method} ${r.path}`).join(', ')}
                </span>
                <div className="flex items-center gap-6">
                  {roles.map(role => (
                    <div key={role} className="w-16 flex justify-center">
                      <PermissionCell
                        enabled={isEnabled(role, perm.rules)}
                        loading={pending.has(`${role}||${perm.id}`)}
                        locked={isLocked(role, perm.id)}
                        onToggle={() => handleToggle(role, perm.id, perm.rules)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        ))}
      </motion.div>
    </div>
  )
}
