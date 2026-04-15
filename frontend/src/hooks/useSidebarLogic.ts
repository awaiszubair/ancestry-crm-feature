import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../config'
import { useWebSocket } from './useWebSocket'
import { playNotificationSound, isNotificationSoundEnabled } from '../utils/soundUtils'

/**
 * Standalone function to mark communications as viewed.
 * Updates localStorage and dispatches a custom event so the
 * sidebar's WebSocket can pick it up without needing its own hook instance.
 */
export function markCommunicationsAsViewedGlobal(): void {
  const newTimestamp = new Date().toISOString()
  localStorage.setItem('communications_last_viewed', newTimestamp)
  window.dispatchEvent(new CustomEvent('communications-viewed', { detail: { since: newTimestamp } }))
}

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

export function useSidebarLogic() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadSmsCount, setUnreadSmsCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  
  // Track previous counts to detect increases
  const prevUnreadCountRef = useRef(0)
  const prevUnreadSmsCountRef = useRef(0)
  // Track last sound play time to prevent duplicate sounds
  const lastSoundPlayTimeRef = useRef<number>(0)

  const fetchNotifications = useCallback(async () => {
    try {
      setNotifLoading(true)
      const response = await axios.get(`${API_URL}/notifications/?limit=5`, {
        withCredentials: true,
      })
      setNotifications(response.data.results || [])
      const newCount = response.data.unread_count || 0
      prevUnreadCountRef.current = newCount
      setUnreadCount(newCount)
    } catch (error) {
      console.error('Error fetching notifications:', error)
    } finally {
      setNotifLoading(false)
    }
  }, [])

  // Check if user is authenticated by trying to fetch notifications
  // Only enable WebSocket if we can successfully authenticate
  const [wsEnabled, setWsEnabled] = useState(false)
  
  useEffect(() => {
    // Check authentication by making a simple API call
    const checkAuth = async () => {
      try {
        const response = await axios.get(`${API_URL}/notifications/count/`, {
          withCredentials: true,
        })
        // If we get a response (even if count is 0), we're authenticated
        const initialCount = response.data.unread_count || 0
        prevUnreadCountRef.current = initialCount
        setUnreadCount(initialCount)
        setWsEnabled(true)
        console.log('WebSocket enabled: User authenticated')
      } catch (error: any) {
        // If we get 401/403, we're not authenticated - disable WebSocket
        if (error.response?.status === 401 || error.response?.status === 403) {
          setWsEnabled(false)
          console.log('WebSocket disabled: User not authenticated')
        } else {
          // Other errors might be temporary, still try to connect
          setWsEnabled(true)
          console.log('WebSocket enabled: Assuming temporary error')
        }
      }
    }
    
    // Only check auth once, and add a small delay to ensure session is ready
    const timer = setTimeout(() => {
      checkAuth()
    }, 1000) // Small delay to ensure session cookies are set
    
    return () => clearTimeout(timer)
  }, [])

  // WebSocket for notification count
  const notificationWs = useWebSocket({
    url: '/ws/notifications/count/',
    onMessage: (message) => {
      if (message.type === 'notification_count' && message.unread_count !== undefined) {
        const newCount = message.unread_count
        const prevCount = prevUnreadCountRef.current
        
        // Only play sound if count increased and sound is enabled
        // Prevent duplicate sounds by checking if sound was played recently (within 500ms)
        const now = Date.now()
        if (newCount > prevCount && isNotificationSoundEnabled() && (now - lastSoundPlayTimeRef.current) > 500) {
          playNotificationSound('notification').catch((error) => {
            console.warn('Failed to play notification sound:', error)
          })
          lastSoundPlayTimeRef.current = now
        }
        
        prevUnreadCountRef.current = newCount
        setUnreadCount(newCount)
      }
    },
    onError: (error) => {
      console.error('Notification WebSocket error:', error)
    },
    enabled: wsEnabled,
  })

  // WebSocket for communication count
  const communicationWs = useWebSocket({
    url: '/ws/communications/count/',
    onMessage: (message) => {
      if (message.type === 'communication_count' && message.unread_count !== undefined) {
        const newCount = message.unread_count
        const prevCount = prevUnreadSmsCountRef.current
        
        // Only play sound if count increased and sound is enabled
        // Prevent duplicate sounds by checking if sound was played recently (within 500ms)
        const now = Date.now()
        if (newCount > prevCount && isNotificationSoundEnabled() && (now - lastSoundPlayTimeRef.current) > 500) {
          playNotificationSound('communication').catch((error) => {
            console.warn('Failed to play notification sound:', error)
          })
          lastSoundPlayTimeRef.current = now
        }
        
        prevUnreadSmsCountRef.current = newCount
        setUnreadSmsCount(newCount)
      }
    },
    onError: (error) => {
      console.error('Communication WebSocket error:', error)
    },
    enabled: wsEnabled,
  })

  // Send initial timestamp when WebSocket connects (once)
  const hasSentInitialSince = useRef(false)
  useEffect(() => {
    if (communicationWs.isConnected && !hasSentInitialSince.current) {
      hasSentInitialSince.current = true
      const lastViewed = localStorage.getItem('communications_last_viewed')
      if (lastViewed) {
        communicationWs.sendMessage({
          type: 'update_since',
          since: lastViewed,
        })
      }
    }
    if (!communicationWs.isConnected) {
      hasSentInitialSince.current = false
    }
  }, [communicationWs.isConnected, communicationWs])

  // Listen for the global "communications-viewed" event from other components
  useEffect(() => {
    const handler = (e: Event) => {
      const since = (e as CustomEvent).detail?.since
      if (since && communicationWs.isConnected) {
        communicationWs.sendMessage({ type: 'update_since', since })
      }
      // Immediately clear the badge
      prevUnreadSmsCountRef.current = 0
      setUnreadSmsCount(0)
    }
    window.addEventListener('communications-viewed', handler)
    return () => window.removeEventListener('communications-viewed', handler)
  }, [communicationWs])

  // Initial fetch for notifications (only when dialog opens)
  useEffect(() => {
    if (notifOpen) {
      fetchNotifications()
    }
  }, [notifOpen, fetchNotifications])

  const markCommunicationsAsViewed = useCallback(() => {
    markCommunicationsAsViewedGlobal()
  }, [])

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
      setNotifOpen(false)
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
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  return {
    notifications,
    unreadCount,
    unreadSmsCount,
    notifLoading,
    notifOpen,
    setNotifOpen,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleDelete,
    handleNotificationClick,
    formatTimeAgo,
    markCommunicationsAsViewed
  }
}


