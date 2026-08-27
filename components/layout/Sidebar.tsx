'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, LayoutTemplate, LogOut, Activity, Zap, Database, MonitorPlay, Users, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth } from '@/contexts/AuthContext'

const navItems = [
  { href: '/dashboard',   label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/templates',   label: 'Segment',     icon: LayoutTemplate },
  { href: '/preferences', label: 'Preferences', icon: Users },
  { href: '/logs',        label: 'Log Explorer',icon: Activity },
  { href: '/live-view',   label: 'Live View',   icon: MonitorPlay },
  { href: '/delivery',    label: 'Delivery',    icon: Zap,        makerOnly: true },
  { href: '/data-source', label: 'Data Source', icon: Database,   makerOnly: true },
  { href: '/user-role',   label: 'User & Role', icon: ShieldCheck, superadminOnly: true },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout, role } = useAuth()
  const isMaker = role === 'maker'
  const isSuperAdmin = role === 'superadmin'

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden lg:flex flex-col w-[240px] bg-card border-r border-border">
      {/* Logo */}
      <div className="px-5 py-4 flex-shrink-0">
        <Link href="/dashboard" className="block group">
          <Image
            src="/logo.png"
            alt="i-notif"
            width={180}
            height={48}
            className="h-24 w-full object-contain object-center transition-transform group-hover:scale-105"
            unoptimized
          />
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
{navItems.filter(item => (!item.makerOnly || isMaker) && (!item.superadminOnly || isSuperAdmin)).map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-muted rounded-md"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <item.icon className={cn('h-4 w-4 relative z-10 flex-shrink-0', isActive && 'text-primary')} />
              <span className="relative z-10">{item.label}</span>
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-primary rounded-full" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-border flex-shrink-0">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-md">
          <Avatar className="h-7 w-7 flex-shrink-0">
            <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
              {user?.username?.slice(0, 2).toUpperCase() ?? 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">{user?.username ?? 'User'}</p>
            <p className="text-[10px] text-muted-foreground capitalize">{user?.role ?? ''}</p>
          </div>
          <button
            onClick={logout}
            aria-label="Log out"
            className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}
