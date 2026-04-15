import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import { Button } from '@/components/ui/button'
import { Check, CheckCheck, Trash2, Bell, ArrowLeft, Settings } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'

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

function NotificationsPage({ user }: { user: any }) {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    document.title = 'Notifications | Ancestry Bureau'
  }, [])

  const fetchNotifications = async (pageNum: number = 1, append: boolean = false) => {
    try {
      if (pageNum === 1) {
        setLoading(true)
      } else {
        setLoadingMore(true)
      }

      const response = await axios.get(`${API_URL}/notifications/`, {
        params: {
          page: pageNum,
          page_size: 20
        },
        withCredentials: true,
      })

      const results = response.data.results || []
      const count = response.data.count || 0
      const next = response.data.next

      if (append) {
        setNotifications(prev => [...prev, ...results])
      } else {
        setNotifications(results)
      }

      setUnreadCount(response.data.unread_count || 0)
      setHasMore(!!next)
    } catch (error) {
      console.error('Error fetching notifications:', error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    fetchNotifications(page, page > 1)
  }, [page])

  const handleMarkAsRead = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await axios.post(`${API_URL}/notifications/${notificationId}/read/`, {}, {
        withCredentials: true,
      })
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await axios.post(`${API_URL}/notifications/read-all/`, {}, {
        withCredentials: true,
      })
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  const handleDelete = async (notificationId: number, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await axios.delete(`${API_URL}/notifications/${notificationId}/`, {
        withCredentials: true,
      })
      const wasUnread = notifications.find(n => n.id === notificationId && !n.is_read)
      setNotifications(prev => prev.filter(n => n.id !== notificationId))
      if (wasUnread) {
        setUnreadCount(prev => Math.max(0, prev - 1))
      }
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.is_read) {
      handleMarkAsRead(notification.id, { stopPropagation: () => {} } as React.MouseEvent)
    }
    if (notification.property_id) {
      // If note_id is present, navigate with note_id query param
      if (notification.note_id) {
        navigate(`/properties/${notification.property_id}?tab=details&noteId=${notification.note_id}`)
      } else {
        navigate(`/properties/${notification.property_id}`)
      }
    }
  }

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      setPage(prev => prev + 1)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-full px-4 py-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-6 w-6" />
              <h1 className="text-2xl font-bold">Notifications</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/notification-settings')}
                className="gap-2"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Button>
              {unreadCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  className="h-8 text-xs"
                >
                  <CheckCheck className="h-3 w-3 mr-1" />
                  Mark all read
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-full px-4 sm:px-6 py-4 sm:py-8 max-w-4xl">

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-12 text-center border rounded-lg">
          <Bell className="h-16 w-16 mx-auto mb-4 text-muted-foreground/40" />
          <p className="font-semibold text-lg mb-2">All caught up!</p>
          <p className="text-sm text-muted-foreground">No notifications</p>
        </div>
      ) : (
        <div className="border rounded-lg divide-y">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              onClick={() => handleNotificationClick(notification)}
              className={`group p-4 hover:bg-accent transition-colors cursor-pointer ${
                !notification.is_read ? 'bg-blue-50/50' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className={`text-sm group-hover:text-white ${!notification.is_read ? 'font-medium' : ''}`}>
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {notification.created_by_name && (
                      <p className="text-xs text-muted-foreground group-hover:text-white">
                        by {notification.created_by_name}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground group-hover:text-white">
                      {formatTimeAgo(notification.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!notification.is_read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => handleMarkAsRead(notification.id, e)}
                    >
                      <Check className="h-3 w-3" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive hover:text-destructive"
                    onClick={(e) => handleDelete(notification.id, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {hasMore && (
            <div className="p-4 text-center">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
                className="w-full"
              >
                {loadingMore ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2" />
                    Loading...
                  </>
                ) : (
                  'Load More'
                )}
              </Button>
            </div>
          )}
        </div>
      )}
      </main>
    </div>
  )
}

export default NotificationsPage
