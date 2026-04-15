import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, MessageSquare, BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface MenuItem {
  title: string
  icon: React.ComponentType<{ className?: string }>
  path: string
}

interface NavigationMenuProps {
  user: { role?: string } | null
  collapsed: boolean
  unreadSmsCount?: number
}

export function NavigationMenu({ user, collapsed, unreadSmsCount = 0 }: NavigationMenuProps) {
  const location = useLocation()

  const menuItems: MenuItem[] = [
    {
      title: 'Properties',
      icon: Home,
      path: '/properties',
    },
    {
      title: 'Communications',
      icon: MessageSquare,
      path: '/communications',
    },
    ...(user?.role === 'admin' ? [
      {
        title: 'Reports',
        icon: BarChart3,
        path: '/reports',
      },
    ] : []),
  ]

  return (
    <nav className="space-y-1">
      {menuItems.map((item) => {
        const Icon = item.icon
        const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/')
        
        return (
          <Link key={item.path} to={item.path}>
            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start gap-3 px-4 py-3 cursor-pointer rounded-lg transition-colors",
                isActive 
                  ? "bg-primary text-primary-foreground hover:bg-primary/90" 
                  : "hover:bg-muted/50 text-foreground",
                collapsed && "justify-center px-0"
              )}
              title={collapsed ? item.title : undefined}
            >
              <div className="relative">
                <Icon className={cn(
                  "h-5 w-5 flex-shrink-0",
                  isActive ? "text-primary-foreground" : "text-foreground",
                  collapsed && "mx-auto"
                )} />
                {collapsed && item.path === '/communications' && unreadSmsCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-destructive rounded-full border-2 border-background" />
                )}
              </div>
              {!collapsed && (
                <span className={cn(
                  "font-medium text-sm",
                  isActive ? "text-primary-foreground" : "text-foreground"
                )}>
                  {item.title}
                </span>
              )}
              {!collapsed && item.path === '/communications' && unreadSmsCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className={cn(
                    "ml-auto h-5 min-w-5 px-1.5 text-xs flex items-center justify-center",
                    isActive && "bg-primary-foreground text-primary"
                  )}
                >
                  {unreadSmsCount > 99 ? '99+' : unreadSmsCount}
                </Badge>
              )}
            </Button>
          </Link>
        )
      })}
    </nav>
  )
}

