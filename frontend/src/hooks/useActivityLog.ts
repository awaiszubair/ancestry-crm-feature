import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

export interface ActivityLogEntry {
  id: number
  user_id: number | null
  user_email: string | null
  user_name: string | null
  action_type: string
  timestamp: string | null
  details: Record<string, unknown>
  ip_address: string | null
  user_agent: string
}

export interface ActivityLogFilters {
  user_id: string
  action_type: string
  date_from: string
  date_to: string
}

export interface ActivityLogResponse {
  results: ActivityLogEntry[]
  count: number
  total_pages: number
  page: number
}

const PAGE_SIZE = 50

export function useActivityLog() {
  const [entries, setEntries] = useState<ActivityLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [count, setCount] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<ActivityLogFilters>({
    user_id: '',
    action_type: '',
    date_from: '',
    date_to: '',
  })
  const [users, setUsers] = useState<Array<{ id: number; email: string; name?: string }>>([])
  const filtersRef = useRef(filters)
  filtersRef.current = filters

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axios.get<{ users?: Array<{ id: number; email: string; name?: string }> }>(`${API_URL}/users/`, { withCredentials: true })
      const list = res.data?.users || []
      setUsers(list.map((u) => ({ id: u.id, email: u.email, name: u.name })))
    } catch {
      setUsers([])
    }
  }, [])

  const fetchLogsReplace = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', '1')
      params.set('page_size', String(PAGE_SIZE))
      const f = filtersRef.current
      if (f.user_id) params.set('user_id', f.user_id)
      if (f.action_type) params.set('action_type', f.action_type)
      if (f.date_from) params.set('date_from', f.date_from)
      if (f.date_to) params.set('date_to', f.date_to)
      const res = await axios.get<ActivityLogResponse>(
        `${API_URL}/users/activity-log/?${params.toString()}`,
        { withCredentials: true }
      )
      setEntries(res.data.results || [])
      setCount(res.data.count ?? 0)
      setTotalPages(res.data.total_pages ?? 0)
      setPage(1)
    } catch {
      setEntries([])
      setCount(0)
      setTotalPages(0)
      setPage(1)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadMore = useCallback(async () => {
    if (loading || loadingMore) return
    if (page >= totalPages) return
    const nextPage = page + 1
    setLoadingMore(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(nextPage))
      params.set('page_size', String(PAGE_SIZE))
      const f = filtersRef.current
      if (f.user_id) params.set('user_id', f.user_id)
      if (f.action_type) params.set('action_type', f.action_type)
      if (f.date_from) params.set('date_from', f.date_from)
      if (f.date_to) params.set('date_to', f.date_to)
      const res = await axios.get<ActivityLogResponse>(
        `${API_URL}/users/activity-log/?${params.toString()}`,
        { withCredentials: true }
      )
      const newResults = res.data.results || []
      setEntries((prev) => [...prev, ...newResults])
      setPage(nextPage)
    } finally {
      setLoadingMore(false)
    }
  }, [page, totalPages, loading, loadingMore])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    fetchLogsReplace()
  }, [fetchLogsReplace, filters.user_id, filters.action_type, filters.date_from, filters.date_to])

  const updateFilter = useCallback((key: keyof ActivityLogFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  const hasMore = page < totalPages

  return {
    entries,
    loading,
    loadingMore,
    count,
    totalPages,
    page,
    filters,
    updateFilter,
    users,
    refetch: fetchLogsReplace,
    loadMore,
    hasMore,
  }
}
