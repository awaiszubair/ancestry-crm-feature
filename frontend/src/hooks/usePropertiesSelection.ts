import { useState } from 'react'
import type { Property } from '../types/properties'
import axios from 'axios'
import { API_URL } from '../config'

type ArchivedFilterValue = 'exclude' | 'all' | 'only'

interface UsePropertiesSelectionParams {
  properties: Property[]
  fetchAllIds?: (filters: any, globalSearch: string, archivedFilter: ArchivedFilterValue) => Promise<number[]>
  filters?: any
  globalSearch?: string
  archivedFilter?: ArchivedFilterValue
}

export function usePropertiesSelection(params: UsePropertiesSelectionParams | Property[]) {
  // Handle both old signature (just properties array) and new signature (params object)
  const properties = Array.isArray(params) ? params : params.properties
  const fetchAllIds = Array.isArray(params) ? undefined : params.fetchAllIds
  const filters = Array.isArray(params) ? undefined : params.filters
  const globalSearch = Array.isArray(params) ? undefined : params.globalSearch
  const archivedFilter = Array.isArray(params) ? undefined : params.archivedFilter

  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())
  const [bulkActionLoading, setBulkActionLoading] = useState(false)
  const [isSelectingAll, setIsSelectingAll] = useState(false)

  const handleSelectAll = async (checked: boolean) => {
    if (!checked) {
      setSelectedRows(new Set())
      return
    }

    // If we have a function to fetch all IDs, use it
    if (fetchAllIds && filters !== undefined && globalSearch !== undefined && archivedFilter !== undefined) {
      try {
        setIsSelectingAll(true)
        const allIds = await fetchAllIds(filters, globalSearch, archivedFilter)
        setSelectedRows(new Set(allIds))
      } catch (error) {
        console.error('Error fetching all property IDs:', error)
        // Fallback to selecting only current page
        setSelectedRows(new Set(properties.map(p => p.id)))
      } finally {
        setIsSelectingAll(false)
      }
    } else {
      // Fallback: select only properties on current page
      setSelectedRows(new Set(properties.map(p => p.id)))
    }
  }

  const handleSelectRow = (id: number, checked: boolean) => {
    const newSelected = new Set(selectedRows)
    if (checked) {
      newSelected.add(id)
    } else {
      newSelected.delete(id)
    }
    setSelectedRows(newSelected)
  }

  const clearSelection = () => {
    setSelectedRows(new Set())
  }

  const isAllSelected = properties.length > 0 && selectedRows.size === properties.length
  const isSomeSelected = selectedRows.size > 0 && selectedRows.size < properties.length

  return {
    selectedRows,
    setSelectedRows,
    bulkActionLoading,
    setBulkActionLoading,
    isSelectingAll,
    handleSelectAll,
    handleSelectRow,
    clearSelection,
    isAllSelected,
    isSomeSelected,
  }
}

