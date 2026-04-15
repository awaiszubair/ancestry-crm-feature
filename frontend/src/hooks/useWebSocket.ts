import { useEffect, useRef, useState, useCallback } from 'react'
import { API_URL } from '@/config'

interface WebSocketMessage {
  type: string
  unread_count?: number
  [key: string]: any
}

interface UseWebSocketOptions {
  url: string
  onMessage?: (message: WebSocketMessage) => void
  onError?: (error: Event) => void
  onOpen?: () => void
  onClose?: () => void
  reconnectInterval?: number
  enabled?: boolean
}

export function useWebSocket(options: UseWebSocketOptions) {
  const {
    url,
    onMessage,
    onError,
    onOpen,
    onClose,
    reconnectInterval = 3000,
    enabled = true,
  } = options

  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const shouldReconnectRef = useRef(true)
  const reconnectAttemptsRef = useRef(0)
  const maxReconnectAttempts = 5

  const connect = useCallback(() => {
    if (!enabled) return
    
    // Prevent duplicate connections
    if (wsRef.current && 
        (wsRef.current.readyState === WebSocket.CONNECTING || 
         wsRef.current.readyState === WebSocket.OPEN)) {
      return
    }

    // Determine WebSocket URL
    // In development, Vite proxy will handle the WebSocket connection
    // The proxy is configured to forward /ws to the backend
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsHost = window.location.host
    const wsUrl = `${wsProtocol}//${wsHost}${url}`

    try {
      // WebSocket connections automatically include cookies from the same origin
      // Since we're using the same host (localhost:3000), cookies will be sent
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        shouldReconnectRef.current = true
        reconnectAttemptsRef.current = 0 // Reset reconnect attempts on successful connection
        if (onOpen) onOpen()
      }

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data)
          setLastMessage(message)
          if (onMessage) onMessage(message)
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        if (onError) onError(error)
      }

      ws.onclose = (event) => {
        setIsConnected(false)
        
        // Log close reason for debugging
        if (event.code === 4001) {
          console.warn('WebSocket closed: Unauthorized (4001) - User may not be authenticated')
          // Don't reconnect for auth errors - wait for user to authenticate
          shouldReconnectRef.current = false
        } else if (event.code !== 1000) {
          console.warn(`WebSocket closed with code: ${event.code}, reason: ${event.reason || 'No reason provided'}`)
        }
        
        if (onClose) onClose()

        // Only attempt to reconnect if:
        // 1. We should reconnect
        // 2. Connection is enabled
        // 3. Not an auth error (4001)
        // 4. Haven't exceeded max reconnect attempts
        if (shouldReconnectRef.current && enabled && event.code !== 4001) {
          reconnectAttemptsRef.current += 1
          
          if (reconnectAttemptsRef.current <= maxReconnectAttempts) {
            // Exponential backoff: wait longer with each attempt
            const backoffDelay = reconnectInterval * Math.pow(2, reconnectAttemptsRef.current - 1)
            reconnectTimeoutRef.current = setTimeout(() => {
              connect()
            }, Math.min(backoffDelay, 30000)) // Max 30 seconds
          } else {
            console.warn(`WebSocket: Max reconnect attempts (${maxReconnectAttempts}) reached. Stopping reconnection.`)
            shouldReconnectRef.current = false
          }
        }
      }
    } catch (error) {
      console.error('Error creating WebSocket:', error)
      if (onError) onError(error as Event)
    }
  }, [url, onMessage, onError, onOpen, onClose, reconnectInterval, enabled])

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    setIsConnected(false)
  }, [])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

  useEffect(() => {
    if (enabled) {
      // Only connect if not already connected or connecting
      if (!wsRef.current || 
          wsRef.current.readyState === WebSocket.CLOSED || 
          wsRef.current.readyState === WebSocket.CLOSING) {
        connect()
      }
    } else {
      disconnect()
    }

    return () => {
      // Only disconnect on unmount or when disabled
      if (!enabled) {
        disconnect()
      }
    }
  }, [enabled, connect, disconnect])

  return {
    isConnected,
    lastMessage,
    sendMessage,
    connect,
    disconnect,
  }
}
