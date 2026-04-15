import { useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, LogOut, User, Settings, UserCog, ClipboardList } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSidebar } from '@/contexts/SidebarContext'
import { useSidebarLogic } from '@/hooks/useSidebarLogic'
import { NavigationMenu } from '@/components/features/Sidebar/NavigationMenu'
import { NotificationPopover } from '@/components/features/Sidebar/NotificationPopover'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface SidebarProps {
  user: { name?: string; email: string; role?: string } | null
  onLogout: () => void
}

function Sidebar({ user, onLogout }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { collapsed, setCollapsed } = useSidebar()
  const logic = useSidebarLogic()
  const baseTitleRef = useRef<string>('Ancestry Bureau')

  // Helper function to update title with notification count
  const updateTitle = useCallback(() => {
    // Get current title and remove any existing notification count prefix
    const currentTitle = document.title.replace(/^\(\d+\)\s*/, '')
    
    // Store the base title (without count) if it has changed
    if (currentTitle && currentTitle !== baseTitleRef.current) {
      baseTitleRef.current = currentTitle
    }

    // Update title with notification count if there are unread notifications
    if (logic.unreadCount > 0) {
      document.title = `(${logic.unreadCount}) ${baseTitleRef.current}`
    } else {
      document.title = baseTitleRef.current
    }
  }, [logic.unreadCount])

  // Update browser title with notification count when count changes
  useEffect(() => {
    updateTitle()
  }, [updateTitle])

  // Re-apply notification count when route changes (after pages set their title)
  useEffect(() => {
    // Give pages a moment to set their title, then re-apply notification count
    const timer = setTimeout(() => {
      updateTitle()
    }, 100)

    return () => clearTimeout(timer)
  }, [location.pathname, updateTitle])

  return (
    <motion.aside
      initial={false}
      animate={{
        width: collapsed ? 80 : 240,
      }}
      className={cn(
        "fixed left-0 top-0 h-screen bg-background border-r flex flex-col transition-all duration-300 z-50",
        collapsed ? "w-20" : "w-60"
      )}
    >
      <div className="flex-1 flex flex-col overflow-y-auto">
        <div className="flex items-center py-6 px-3 gap-2">
          {!collapsed && (
            <img
              src="/ancestry-bureau-logo.svg"
              alt="Ancestry Bureau"
              className="h-8 w-auto object-contain flex-1 min-w-0"
              style={{ maxHeight: '32px' }}
            />
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className={cn("h-8 w-8 flex-shrink-0", collapsed && "mx-auto")}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        <div className="border-t"></div>

        <div className="flex-1 px-2 py-3">
          <NavigationMenu user={user} collapsed={collapsed} unreadSmsCount={logic.unreadSmsCount} />
        </div>

        <div className="mt-auto py-5 px-1 border-t space-y-3">
          <NotificationPopover
            notifications={logic.notifications}
            unreadCount={logic.unreadCount}
            loading={logic.notifLoading}
            open={logic.notifOpen}
            onOpenChange={logic.setNotifOpen}
            formatTimeAgo={logic.formatTimeAgo}
            onMarkAsRead={logic.handleMarkAsRead}
            onMarkAllAsRead={logic.handleMarkAllAsRead}
            onDelete={logic.handleDelete}
            onClick={logic.handleNotificationClick}
            collapsed={collapsed}
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 px-3 py-2 cursor-pointer hover:bg-transparent hover:text-foreground",
                  collapsed && "justify-center px-0"
                )}
                title={collapsed ? user?.role || 'User' : undefined}
              >
                <User className={cn("h-5 w-5", collapsed && "mx-auto")} />
                {!collapsed && (
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{user?.name || 'User'}</span>
                    <span className="text-xs text-muted-foreground capitalize">{user?.role || 'User'}</span>
                  </div>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <div className="text-sm font-medium">{user?.email}</div>
                <div className="text-xs text-muted-foreground">{user?.role || 'User'}</div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              {user?.role === 'admin' && (
                <>
                  <DropdownMenuItem onClick={() => navigate('/users')} className="cursor-pointer">
                    <UserCog className="mr-2 h-4 w-4" />
                    Users
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/activity-log')} className="cursor-pointer">
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Activity Log
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onLogout()} className="cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.aside>
  )
}

export default Sidebar

