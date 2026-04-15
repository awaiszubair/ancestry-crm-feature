import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import type { ArchivedFilterValue } from './usePropertiesFilters'

interface CachedNavData {
  ids: number[]
  hash: string
  timestamp: number
}

const CACHE_KEY = 'propertyNavIds'
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

function computeHash(filters: Record<string, any>, sort: { sortBy: string | null; sortOrder: string }, archivedFilter: string, globalSearch: string): string {
  return JSON.stringify({ filters, sort, archivedFilter, globalSearch })
}

function archivedParam(archivedFilter: ArchivedFilterValue): Record<string, string> {
  if (archivedFilter === 'exclude') return { archived: 'false' }
  if (archivedFilter === 'only') return { archived: 'true' }
  return {}
}

export interface PropertyNavigation {
  prevId: number | null
  nextId: number | null
  currentIndex: number
  totalCount: number
  goToPrev: () => void
  goToNext: () => void
  hasNavigation: boolean
  loading: boolean
}

export function usePropertyNavigation(propertyId: string | undefined, editing: boolean): PropertyNavigation {
  const navigate = useNavigate()
  const [ids, setIds] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const [hasFilters, setHasFilters] = useState(false)

  useEffect(() => {
    // Read persisted filters and sort from localStorage
    let filters: Record<string, any> = {}
    let archivedFilter: ArchivedFilterValue = 'exclude'
    let globalSearch = ''
    let sortBy: string | null = null
    let sortOrder: 'asc' | 'desc' = 'asc'

    try {
      const rawFilters = localStorage.getItem('propertiesListFilters')
      if (rawFilters) {
        const parsed = JSON.parse(rawFilters)
        archivedFilter = parsed.archivedFilter ?? 'exclude'
        globalSearch = parsed.globalSearch ?? ''
        filters = parsed.filters ?? {}
      } else {
        // No filters in localStorage — user hasn't visited the list page
        setHasFilters(false)
        return
      }
    } catch {
      setHasFilters(false)
      return
    }

    try {
      const rawPagination = localStorage.getItem('propertiesPagination')
      if (rawPagination) {
        const parsed = JSON.parse(rawPagination)
        sortBy = parsed.sortBy ?? null
        sortOrder = parsed.sortOrder ?? 'asc'
      }
    } catch {
      // Use defaults
    }

    setHasFilters(true)

    const hash = computeHash(filters, { sortBy, sortOrder }, archivedFilter, globalSearch)

    // Check sessionStorage cache
    try {
      const cached = sessionStorage.getItem(CACHE_KEY)
      if (cached) {
        const data: CachedNavData = JSON.parse(cached)
        if (data.hash === hash && Date.now() - data.timestamp < CACHE_TTL) {
          setIds(data.ids)
          return
        }
      }
    } catch {
      // Cache miss
    }

    // Fetch all property IDs matching the filters/sort
    const fetchIds = async () => {
      setLoading(true)
      try {
        const params: any = {
          ...archivedParam(archivedFilter),
          page: 1,
          page_size: 10000,
          fields: 'id',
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

        const response = await axios.get(`${API_URL}/properties/`, {
          params,
          withCredentials: true,
        })

        const fetchedIds: number[] = response.data.results
          ? response.data.results.map((p: any) => p.id)
          : []

        setIds(fetchedIds)

        // Cache in sessionStorage
        try {
          const cacheData: CachedNavData = {
            ids: fetchedIds,
            hash,
            timestamp: Date.now(),
          }
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(cacheData))
        } catch {
          // sessionStorage full or unavailable
        }
      } catch (error) {
        console.error('Error fetching property IDs for navigation:', error)
        setIds([])
      } finally {
        setLoading(false)
      }
    }

    fetchIds()
  }, []) // Run once on mount — filters are read from localStorage

  const numericId = propertyId ? parseInt(propertyId, 10) : NaN
  const currentIndex = isNaN(numericId) ? -1 : ids.indexOf(numericId)

  const prevId = currentIndex > 0 ? ids[currentIndex - 1] : null
  const nextId = currentIndex >= 0 && currentIndex < ids.length - 1 ? ids[currentIndex + 1] : null

  const hasNavigation = hasFilters && ids.length > 0 && currentIndex >= 0

  const goToPrev = useCallback(() => {
    if (prevId !== null && !editing) {
      navigate(`/properties/${prevId}`)
    }
  }, [prevId, editing, navigate])

  const goToNext = useCallback(() => {
    if (nextId !== null && !editing) {
      navigate(`/properties/${nextId}`)
    }
  }, [nextId, editing, navigate])

  return useMemo(() => ({
    prevId,
    nextId,
    currentIndex,
    totalCount: ids.length,
    goToPrev,
    goToNext,
    hasNavigation,
    loading,
  }), [prevId, nextId, currentIndex, ids.length, goToPrev, goToNext, hasNavigation, loading])
}
