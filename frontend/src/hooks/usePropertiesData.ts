import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import type { Property, KPIs, User, State } from '../types/properties'
import type { ArchivedFilterValue } from './usePropertiesFilters'

interface UsePropertiesDataParams {
  archivedFilter: ArchivedFilterValue
  filters: Record<string, any>
  globalSearch: string
  currentPage: number
  pageSize: number
  sortBy: string | null
  sortOrder: 'asc' | 'desc'
  prioritizeIds?: Set<number>
}

function archivedParam(archivedFilter: ArchivedFilterValue): Record<string, string> | Record<string, never> {
  if (archivedFilter === 'exclude') return { archived: 'false' }
  if (archivedFilter === 'only') return { archived: 'true' }
  return {}
}

export function usePropertiesData(params: UsePropertiesDataParams) {
  const navigate = useNavigate()
  const { archivedFilter, filters, globalSearch, currentPage, pageSize, sortBy, sortOrder, prioritizeIds } = params

  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [kpis, setKpis] = useState<KPIs>({
    totalProperties: 0,
    totalEquity: 0,
    activeJudgments: 0,
    upcomingAuctions: 0,
  })
  const [usersList, setUsersList] = useState<User[]>([])
  const [states, setStates] = useState<State[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/users/for-assignment/`, {
        withCredentials: true,
      })
      setUsersList(response.data.users || [])
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  const fetchStates = async () => {
    try {
      const response = await axios.get(`${API_URL}/states/`, {
        withCredentials: true,
      })
      setStates(response.data.results || [])
    } catch (error) {
      console.error('Error fetching states:', error)
    }
  }

  const fetchStatistics = async () => {
    try {
      const params: any = {
        ...archivedParam(archivedFilter),
      }
      
      Object.keys(filters).forEach(key => {
        if (filters[key] !== '' && filters[key] !== null && filters[key] !== undefined) {
          if (key === 'assigned_to' && filters[key] === '__unassigned__') {
            params[key] = '__unassigned__'
          } else {
            params[key] = filters[key]
          }
        }
      })

      if (globalSearch) {
        params.search = globalSearch
      }
      
      const response = await axios.get(`${API_URL}/properties/statistics/`, {
        params,
        withCredentials: true,
      })
      
      setKpis({
        totalProperties: response.data.total_properties || 0,
        totalEquity: response.data.total_equity || 0,
        activeJudgments: response.data.active_judgments || 0,
        upcomingAuctions: response.data.upcoming_auctions || 0,
      })
    } catch (error) {
      console.error('Error fetching statistics:', error)
    }
  }

  const fetchProperties = async () => {
    try {
      setLoading(true)
      const params: any = {
        ...archivedParam(archivedFilter),
        page: currentPage,
        page_size: pageSize,
      }
      
      if (sortBy) {
        params.ordering = sortOrder === 'asc' ? sortBy : `-${sortBy}`
      }
      
      Object.keys(filters).forEach(key => {
        if (filters[key] !== '' && filters[key] !== null && filters[key] !== undefined) {
          if (key === 'assigned_to' && filters[key] === '__unassigned__') {
            params[key] = '__unassigned__'
          } else {
            params[key] = filters[key]
          }
        }
      })

      if (globalSearch) {
        params.search = globalSearch
      }

      if (prioritizeIds && prioritizeIds.size > 0) {
        params.prioritize_ids = Array.from(prioritizeIds).join(',')
      }

      const response = await axios.get(`${API_URL}/properties/`, {
        params,
        withCredentials: true,
      })
      
      if (response.data.results) {
        // Dedupe by id in case backend ever returns duplicate rows (e.g. from M2M joins)
        const list = response.data.results as Property[]
        const seen = new Set<number>()
        const deduped = list.filter((p) => {
          const id = p.id
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })
        setProperties(deduped)
        setTotalPages(Math.ceil((response.data.count || 0) / pageSize))
        setTotalCount(response.data.count || 0)
      } else {
        const list = Array.isArray(response.data) ? response.data : []
        const seen = new Set<number>()
        const deduped = (list as Property[]).filter((p) => {
          const id = p.id
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })
        setProperties(deduped)
        setTotalPages(1)
        setTotalCount(deduped.length)
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
      } else {
        console.error('Error fetching properties:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProperties()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archivedFilter, currentPage, sortBy, sortOrder, filters, pageSize, globalSearch, prioritizeIds])

  useEffect(() => {
    fetchStatistics()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archivedFilter, filters, globalSearch])

  useEffect(() => {
    fetchStates()
    fetchStatistics()
    fetchUsers()
  }, [])

  return {
    properties,
    setProperties,
    loading,
    kpis,
    usersList,
    states,
    totalPages,
    totalCount,
    refetchProperties: fetchProperties,
    refetchStatistics: fetchStatistics,
  }
}

