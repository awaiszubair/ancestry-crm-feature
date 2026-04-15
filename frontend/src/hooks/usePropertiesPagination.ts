import { useState, useEffect } from 'react'

interface PaginationState {
  currentPage: number
  pageSize: number
  sortBy: string | null
  sortOrder: 'asc' | 'desc'
}

const STORAGE_KEY = 'propertiesPagination'

function loadPaginationState(): PaginationState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<PaginationState>
      return {
        currentPage: parsed.currentPage ?? 1,
        pageSize: parsed.pageSize ?? (() => {
          const legacy = localStorage.getItem('propertiesPageSize')
          return legacy ? parseInt(legacy, 10) : 20
        })(),
        sortBy: parsed.sortBy ?? null,
        sortOrder: parsed.sortOrder ?? 'asc',
      }
    }
  } catch (error) {
    console.warn('Failed to load pagination from localStorage:', error)
  }
  
  // Fallback to legacy pageSize if available
  const legacyPageSize = localStorage.getItem('propertiesPageSize')
  return {
    currentPage: 1,
    pageSize: legacyPageSize ? parseInt(legacyPageSize, 10) : 20,
    sortBy: null,
    sortOrder: 'asc',
  }
}

export function usePropertiesPagination() {
  const initialState = loadPaginationState()
  
  const [currentPage, setCurrentPage] = useState(initialState.currentPage)
  const [pageSize, setPageSize] = useState(initialState.pageSize)
  const [sortBy, setSortBy] = useState<string | null>(initialState.sortBy)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(initialState.sortOrder)

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(columnKey)
      setSortOrder('asc')
    }
    setCurrentPage(1)
  }

  const getSortIcon = (columnKey: string) => {
    if (sortBy !== columnKey) {
      return 'ArrowUpDown'
    }
    return sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown'
  }

  useEffect(() => {
    try {
      const state: PaginationState = {
        currentPage,
        pageSize,
        sortBy,
        sortOrder,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      // Keep legacy key for backward compatibility
      localStorage.setItem('propertiesPageSize', pageSize.toString())
    } catch (error) {
      console.warn('Failed to persist pagination to localStorage:', error)
    }
  }, [currentPage, pageSize, sortBy, sortOrder])

  return {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    sortBy,
    sortOrder,
    handleSort,
    getSortIcon,
  }
}

