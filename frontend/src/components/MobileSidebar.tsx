import React from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, User, Settings, UserCog, ClipboardList, X } from 'lucide-react'
import { cn } from '@/lib/utils'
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
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'
import { useSidebar } from '@/contexts/SidebarContext'

interface MobileSidebarProps {
  user: { name?: string; email: string; role?: string } | null
  onLogout: () => void
}

export function MobileSidebar({ user, onLogout }: MobileSidebarProps) {
  const navigate = useNavigate()
  const { mobileOpen, setMobileOpen, isMobile } = useSidebar()
  const logic = useSidebarLogic()

  if (!isMobile) return null

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <SheetContent side="left" className="w-60 p-0">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-center py-6 px-6 relative border-b">
            <img 
              src="/ancestry-bureau-logo.svg" 
              alt="Ancestry Bureau" 
              className="h-8 w-auto object-contain"
              style={{ maxHeight: '32px' }}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(false)}
              className="h-8 w-8 flex-shrink-0 absolute right-5"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 px-2 py-3 overflow-y-auto">
            <NavigationMenu user={user} collapsed={false} unreadSmsCount={logic.unreadSmsCount} />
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
              collapsed={false}
            />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 px-3 py-2 cursor-pointer hover:bg-transparent hover:text-foreground"
                >
                  <User className="h-5 w-5" />
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{user?.name || 'User'}</span>
                    <span className="text-xs text-muted-foreground capitalize">{user?.role || 'User'}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <div className="text-sm font-medium">{user?.email}</div>
                  <div className="text-xs text-muted-foreground">{user?.role || 'User'}</div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { navigate('/settings'); setMobileOpen(false); }} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                {user?.role === 'admin' && (
                  <>
                    <DropdownMenuItem onClick={() => { navigate('/users'); setMobileOpen(false); }} className="cursor-pointer">
                      <UserCog className="mr-2 h-4 w-4" />
                      Users
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { navigate('/activity-log'); setMobileOpen(false); }} className="cursor-pointer">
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
      </SheetContent>
    </Sheet>
  )
}

