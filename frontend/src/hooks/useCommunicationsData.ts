import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Communication, CommunicationProperty, CommunicationUser } from '../types/communications'

const PAGE_SIZE = 50

export function useCommunicationsData() {
  const [communications, setCommunications] = useState<Communication[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [twilioConfigured, setTwilioConfigured] = useState(false)
  const [properties, setProperties] = useState<CommunicationProperty[]>([])
  const [users, setUsers] = useState<CommunicationUser[]>([])
  const nextOffsetRef = useRef(0)

  const checkTwilioConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/communications/twilio/status/`, {
        withCredentials: true,
      })
      setTwilioConfigured(response.data.is_configured)
    } catch (error) {
      console.error('Error checking Twilio config:', error)
      setTwilioConfigured(false)
    }
  }

  const fetchCommunications = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/communications/?limit=${PAGE_SIZE}&offset=0`, {
        withCredentials: true,
      })
      setCommunications(response.data.results || [])
      setHasMore(response.data.has_more || false)
      nextOffsetRef.current = response.data.next_offset || PAGE_SIZE
    } catch (error) {
      console.error('Error fetching communications:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMoreCommunications = useCallback(async () => {
    if (loadingMore || !hasMore) return
    try {
      setLoadingMore(true)
      const response = await axios.get(
        `${API_URL}/communications/?limit=${PAGE_SIZE}&offset=${nextOffsetRef.current}`,
        { withCredentials: true }
      )
      const newResults = response.data.results || []
      setCommunications(prev => [...prev, ...newResults])
      setHasMore(response.data.has_more || false)
      nextOffsetRef.current = response.data.next_offset || nextOffsetRef.current + PAGE_SIZE
    } catch (error) {
      console.error('Error loading more communications:', error)
    } finally {
      setLoadingMore(false)
    }
  }, [loadingMore, hasMore])

  const refreshCommunications = async () => {
    setRefreshing(true)
    await fetchCommunications()
    setRefreshing(false)
  }

  const fetchProperties = async () => {
    try {
      const response = await axios.get(`${API_URL}/properties/?limit=500`, {
        withCredentials: true,
      })
      setProperties(response.data.results || [])
    } catch (error) {
      console.error('Error fetching properties:', error)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/users/`, {
        withCredentials: true,
      })
      const userData = Array.isArray(response.data)
        ? response.data
        : (response.data?.results || response.data?.users || [])
      setUsers(userData)
    } catch (error) {
      console.error('Error fetching users:', error)
      setUsers([])
    }
  }

  useEffect(() => {
    checkTwilioConfig()
    fetchCommunications()
    fetchProperties()
    fetchUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    communications,
    setCommunications,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    twilioConfigured,
    properties,
    users,
    refetchCommunications: fetchCommunications,
    refreshCommunications,
    loadMoreCommunications,
  }
}
