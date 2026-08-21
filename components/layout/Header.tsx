'use client'

import { usePathname } from 'next/navigation'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { MobileSidebar } from './MobileSidebar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const segmentMap: Record<string, string> = {
  dashboard: 'Dashboard',
  'email-templates': 'Email Templates',
  'whatsapp-templates': 'WhatsApp Templates',
  'sms-templates': 'SMS Templates',
  logs: 'Log Explorer',
  new: 'New',
}

function getBreadcrumbs(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  return segments.map((seg, i) => ({
    label: segmentMap[seg] ?? 'Edit',
    href: '/' + segments.slice(0, i + 1).join('/'),
    isLast: i === segments.length - 1,
  }))
}

export function Header() {
  const pathname = usePathname()
  const crumbs = getBreadcrumbs(pathname)

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-[240px] z-30 h-[56px] flex items-center justify-between px-4 lg:px-6 bg-background/90 backdrop-blur-sm border-b border-border">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, i) => (
              <BreadcrumbItem key={crumb.href}>
                {i > 0 && <BreadcrumbSeparator />}
                {crumb.isLast ? (
                  <BreadcrumbPage className="text-foreground font-medium text-sm">{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={crumb.href} className="text-muted-foreground hover:text-foreground text-sm">{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
        </Button>
        <Avatar className="h-7 w-7 ml-1 cursor-pointer">
          <AvatarFallback className="text-xs bg-primary/15 text-primary dark:bg-primary/20 dark:text-primary/80">AD</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
