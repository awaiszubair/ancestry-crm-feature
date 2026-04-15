import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface Notification {
  id: number
  message: string
  is_read: boolean
  property_id?: number
  note_id?: number
  created_at: string
  created_by_name?: string
  created_by_email?: string
  [key: string]: any
}

interface NotificationPopoverProps {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  formatTimeAgo: (dateString: string) => string
  onMarkAsRead: (id: number, e: React.MouseEvent) => void
  onMarkAllAsRead: () => void
  onDelete: (id: number, e: React.MouseEvent) => void
  onClick: (notification: Notification) => void
  collapsed?: boolean
}

export function NotificationPopover({
  notifications,
  unreadCount,
  loading,
  open,
  onOpenChange,
  formatTimeAgo,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onClick,
  collapsed = false
}: NotificationPopoverProps) {
  const navigate = useNavigate()

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          className={cn(
            "w-full justify-start gap-3 px-3 py-2.5 relative",
            collapsed && "justify-center px-0"
          )}
          title={collapsed ? "Notifications" : undefined}
        >
          <div className="relative inline-flex">
            <Bell className={cn("h-5 w-5", collapsed && "mx-auto")} />
            {unreadCount > 0 && (
              <span className="absolute rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center -top-1 -right-1 h-4 w-4">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          {!collapsed && (
            <span className="font-medium text-sm">Notifications</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start" side="right" sideOffset={8}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onMarkAllAsRead}
              className="h-7 text-xs"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
              <p className="font-semibold text-sm mb-1">All caught up!</p>
              <p className="text-xs text-muted-foreground">No new notifications</p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => onClick(notification)}
                  className={`group p-4 hover:bg-accent transition-colors cursor-pointer ${
                    !notification.is_read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm group-hover:text-white ${!notification.is_read ? 'font-medium' : ''}`}>
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground group-hover:text-white mt-1">
                        {formatTimeAgo(notification.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!notification.is_read && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => onMarkAsRead(notification.id, e)}
                        >
                          <Check className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={(e) => onDelete(notification.id, e)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <div className="p-3 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onOpenChange(false)
              navigate('/notifications')
            }}
            className="w-full text-xs"
          >
            View all notifications
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

