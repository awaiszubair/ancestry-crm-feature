import { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Communication } from '../types/communications'

interface UseCommunicationPanelMessagesParams {
  heirId: number | null
  onUpdate?: () => void
}

export function useCommunicationPanelMessages(params: UseCommunicationPanelMessagesParams) {
  const { heirId, onUpdate } = params
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [communications, setCommunications] = useState<Communication[]>([])
  const [loadingComms, setLoadingComms] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchHeirCommunications = useCallback(async (heirIdParam: number, offset: number = 0, search: string = '') => {
    try {
      if (offset === 0) {
        setLoadingComms(true)
      } else {
        setLoadingMore(true)
      }
      
      const params = new URLSearchParams({
        limit: '30',
        offset: offset.toString(),
      })
      if (search) {
        params.append('search', search)
      }
      
      const response = await axios.get(`${API_URL}/heirs/${heirIdParam}/communications/?${params.toString()}`, {
        withCredentials: true,
      })
      
      if (offset === 0) {
        setCommunications(response.data.results || [])
      } else {
        setCommunications(prev => [...(response.data.results || []), ...prev])
      }
      
      setHasMore(response.data.has_more || false)
      setNextOffset(response.data.next_offset || null)
      onUpdate?.()
    } catch (error) {
      console.error('Error fetching communications:', error)
    } finally {
      setLoadingComms(false)
      setLoadingMore(false)
    }
  }, [onUpdate])
  
  const loadMoreMessages = useCallback(async () => {
    if (!heirId || !hasMore || loadingMore || nextOffset === null) return
    
    await fetchHeirCommunications(heirId, nextOffset, searchQuery)
  }, [heirId, hasMore, loadingMore, nextOffset, searchQuery, fetchHeirCommunications])

  useEffect(() => {
    if (heirId) {
      isInitialLoadRef.current = true
      setCommunications([])
      setNextOffset(null)
      setHasMore(false)
      setSearchQuery('')
      fetchHeirCommunications(heirId, 0, '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heirId])
  
  // Refetch when search query changes (debounced)
  useEffect(() => {
    if (!heirId) return
    
    const timeoutId = setTimeout(() => {
      setCommunications([])
      setNextOffset(null)
      setHasMore(false)
      fetchHeirCommunications(heirId, 0, searchQuery)
    }, 300) // Debounce search by 300ms
    
    return () => clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, heirId])

  // Only scroll to bottom on initial load, not when loading older messages
  const isInitialLoadRef = useRef(true)
  useEffect(() => {
    if (isInitialLoadRef.current && communications.length > 0 && !loadingComms) {
      scrollToBottom()
      isInitialLoadRef.current = false
    }
  }, [communications, loadingComms])

  // Sort communications by date ascending
  const sortedCommunications = [...communications].sort((a, b) => 
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  // Group messages by date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000)
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'long' })
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  const groupedMessages = sortedCommunications.reduce((groups, comm) => {
    const date = formatDate(comm.created_at)
    if (!groups[date]) {
      groups[date] = []
    }
    groups[date].push(comm)
    return groups
  }, {} as Record<string, Communication[]>)

  return {
    communications,
    loadingComms,
    loadingMore,
    hasMore,
    searchQuery,
    setSearchQuery,
    groupedMessages,
    messagesEndRef,
    loadMoreMessages,
    refetchMessages: () => heirId && fetchHeirCommunications(heirId, 0, searchQuery),
  }
}

