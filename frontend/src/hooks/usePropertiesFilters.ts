import { useState, useRef, useEffect } from 'react'
import type { User } from '../types/properties'

interface UsePropertiesFiltersParams {
  onFilterChange: () => void
  usersList: User[]
  getStatusLabel: (status: string | null | undefined) => string
  persistKey?: string
}

export type ArchivedFilterValue = 'exclude' | 'all' | 'only'

interface StoredFiltersState {
  archivedFilter: ArchivedFilterValue
  globalSearch: string
  filters: Record<string, any>
}

export function usePropertiesFilters(params: UsePropertiesFiltersParams) {
  const { onFilterChange, usersList, getStatusLabel, persistKey } = params
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const initialStateRef = useRef<StoredFiltersState | null>(null)
  const isInitialMountRef = useRef(true)
  const hasRestoredFromStorageRef = useRef(false)
  const previousGlobalSearchRef = useRef<string>('')

  if (!initialStateRef.current) {
    const defaultState: StoredFiltersState = {
      archivedFilter: 'exclude',
      globalSearch: '',
      filters: {},
    }

    if (!persistKey) {
      initialStateRef.current = defaultState
    } else {
      try {
        const rawState = localStorage.getItem(persistKey)
        if (rawState) {
          const parsedState = JSON.parse(rawState) as Partial<StoredFiltersState & { showArchived?: boolean }>
          // Migrate old showArchived boolean to archivedFilter
          const archivedFilter = parsedState.archivedFilter ?? (parsedState.showArchived ? 'all' : 'exclude')
          initialStateRef.current = {
            archivedFilter,
            globalSearch: parsedState.globalSearch ?? defaultState.globalSearch,
            filters: parsedState.filters ?? defaultState.filters,
          }
          hasRestoredFromStorageRef.current = true
        } else {
          initialStateRef.current = defaultState
        }
      } catch (error) {
        console.warn('Failed to load saved filters from localStorage:', error)
        initialStateRef.current = defaultState
      }
    }
  }

  const [archivedFilter, setArchivedFilter] = useState(initialStateRef.current.archivedFilter)
  const [globalSearch, setGlobalSearch] = useState(initialStateRef.current.globalSearch)
  const [filters, setFilters] = useState<Record<string, any>>(initialStateRef.current.filters)
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)
  
  // Initialize previousGlobalSearchRef with the initial value
  if (previousGlobalSearchRef.current === '') {
    previousGlobalSearchRef.current = initialStateRef.current.globalSearch
  }

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
    onFilterChange()
  }

  const clearFilters = () => {
    setFilters({})
    setGlobalSearch('')
    setArchivedFilter('exclude')
    onFilterChange()
  }

  const removeFilter = (key: string) => {
    if (key === 'archived') {
      setArchivedFilter('exclude')
    } else {
      setFilters(prev => {
        const newFilters = { ...prev }
        delete newFilters[key]
        return newFilters
      })
    }
    onFilterChange()
  }

  const getActiveFilters = (usersListForFilters: User[] = usersList) => {
    const filterLabels: Record<string, string> = {
      property_owner_name_attom: 'Owner Name',
      property_address: 'Address',
      property_address_city: 'City',
      property_address_state: 'State',
      county: 'County',
      case_cause_number: 'Case Number',
      auction_date_attom__gte: 'Auction Date From',
      auction_date_attom__lte: 'Auction Date To',
      value_attom__gte: 'Min Value',
      value_attom__lte: 'Max Value',
      estimated_equity_attom__gte: 'Min Equity',
      estimated_equity_attom__lte: 'Max Equity',
      status: 'Status',
      assigned_to: 'Assigned To',
      occupancy_status: 'Occupancy',
      lead_type: 'Lead Type',
      active_or_recent_mls_listing: 'Active or Recent MLS',
      enrich_status_attom: 'Pre-Data API Status',
      enrich_status_reapi: 'RE API Status',
      enrich_status_doxpop: 'Court Records API Status',
      enrich_status_enformion: 'Skip Trace API Status',
      is_deceased: 'Deceased',
    }
    
    const getEnrichStatusLabel = (status: string): string => {
      const statusMap: Record<string, string> = {
        'not_called': 'Not Called',
        'success': 'Success',
        'failed': 'Failed',
      }
      return statusMap[status] || status
    }

    const getStatusLabelForValue = (statusValue: string): string => {
      return getStatusLabel(statusValue)
    }
    
    const getStateLabel = (stateCode: string): string => {
      // States are typically just codes like 'IN', 'MI', etc.
      return stateCode
    }

    const filterEntries = Object.keys(filters)
      .filter(key => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(key => {
        const filterValue = filters[key]
        let displayValue: string | string[] = filterValue
        
        // Handle comma-separated values (multiple selections)
        const values = typeof filterValue === 'string' && filterValue.includes(',') 
          ? filterValue.split(',').filter(Boolean)
          : [filterValue]
        
        if (key === 'status') {
          displayValue = values.map(v => getStatusLabelForValue(v)).join(', ')
        } else if (key === 'assigned_to') {
          displayValue = values.map(v => {
            if (v === '__unassigned__') {
              return 'Unassigned'
            }
            const user = usersListForFilters.find(u => u.id.toString() === v.toString())
            return user ? (user.name || user.email) : v
          }).join(', ')
        } else if (key === 'property_address_state') {
          displayValue = values.join(', ')
        } else if (key === 'occupancy_status') {
          const labels: Record<string, string> = { vacant: 'Vacant', occupied: 'Occupied', unknown: 'Unknown' }
          displayValue = values.map((v: string) => labels[v] || v).join(', ')
        } else if (key === 'lead_type') {
          const labels: Record<string, string> = { alive: 'Alive', deceased: 'Deceased', victim: 'Victim', surplus: 'Surplus' }
          displayValue = values.map((v: string) => labels[v] || v).join(', ')
        } else if (key === 'active_or_recent_mls_listing') {
          displayValue = values.map((v: string) => (v === 'y' ? 'Y' : v === 'n' ? 'N' : 'Blank')).join(', ')
        } else if (key.startsWith('enrich_status_')) {
          displayValue = values.map(v => getEnrichStatusLabel(v)).join(', ')
        } else if (key === 'is_deceased') {
          displayValue = values.map((v: string) => (v === 'true' ? 'Yes' : 'No')).join(', ')
        } else {
          displayValue = values.join(', ')
        }
        
        return {
          key,
          label: filterLabels[key] || key,
          value: displayValue
        }
      })

    // Include archived filter in active filters when not "exclude"
    if (archivedFilter !== 'exclude') {
      filterEntries.push({
        key: 'archived',
        label: 'Archived',
        value: archivedFilter === 'only' ? 'Archived only' : 'All'
      })
    }
    return filterEntries
  }

  // Debounce global search
  useEffect(() => {
    // Skip if search hasn't actually changed from previous value
    if (globalSearch === previousGlobalSearchRef.current) {
      return
    }
    
    // Update previous value
    previousGlobalSearchRef.current = globalSearch
    
    // Skip on initial mount if we restored from localStorage and search matches initial
    if (isInitialMountRef.current && hasRestoredFromStorageRef.current) {
      const initialSearch = initialStateRef.current?.globalSearch || ''
      // If the current search matches what we restored, don't trigger onFilterChange
      if (globalSearch === initialSearch) {
        return
      }
    }
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      // Mark initial mount as complete when we actually trigger a change
      if (isInitialMountRef.current) {
        isInitialMountRef.current = false
      }
      onFilterChange()
    }, 500)
    
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalSearch])
  
  // Mark initial mount as complete after filters have been restored and effects have run
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isInitialMountRef.current) {
        isInitialMountRef.current = false
      }
    }, 2000)
    
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!persistKey) return

    const storedState: StoredFiltersState = {
      archivedFilter,
      globalSearch,
      filters,
    }

    try {
      localStorage.setItem(persistKey, JSON.stringify(storedState))
    } catch (error) {
      console.warn('Failed to persist filters to localStorage:', error)
    }
  }, [persistKey, archivedFilter, globalSearch, filters])

  const setArchivedFilterWithNotify = (value: ArchivedFilterValue) => {
    setArchivedFilter(value)
    onFilterChange()
  }

  return {
    archivedFilter,
    setArchivedFilter: setArchivedFilterWithNotify,
    globalSearch,
    setGlobalSearch,
    filters,
    setFilters,
    filterDrawerOpen,
    setFilterDrawerOpen,
    handleFilterChange,
    clearFilters,
    removeFilter,
    getActiveFilters,
  }
}

