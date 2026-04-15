import { useState, useMemo } from 'react'
import type { Communication } from '../types/communications'

export function useCommunicationsFilters(communications: Communication[]) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterProperty, setFilterProperty] = useState('all')
  const [filterOutcome, setFilterOutcome] = useState('all')
  const [filterAssignedTo, setFilterAssignedTo] = useState('all')

  const filteredCommunications = useMemo(() => {
    return communications.filter(comm => {
      if (filterType !== 'all' && comm.communication_type !== filterType) return false
      if (filterStatus !== 'all' && comm.status !== filterStatus) return false
      if (filterProperty !== 'all' && comm.property !== parseInt(filterProperty)) return false
      if (filterOutcome !== 'all' && comm.outcome !== filterOutcome) return false
      if (filterAssignedTo !== 'all' && comm.initiated_by !== parseInt(filterAssignedTo)) return false
      
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchesHeir = comm.heir_name?.toLowerCase().includes(query)
        const matchesAddress = comm.property_address?.toLowerCase().includes(query)
        const matchesPhone = comm.to_number?.includes(query)
        const matchesMessage = comm.message?.toLowerCase().includes(query)
        if (!matchesHeir && !matchesAddress && !matchesPhone && !matchesMessage) return false
      }
      
      return true
    })
  }, [communications, searchQuery, filterType, filterStatus, filterProperty, filterOutcome, filterAssignedTo])

  // Group communications by property
  const groupedByProperty = useMemo(() => {
    return filteredCommunications.reduce((acc: Record<string | number, { property_id?: number; property_address?: string; communications: Communication[] }>, comm) => {
      const key = comm.property || 'no_property'
      if (!acc[key]) {
        acc[key] = {
          property_id: comm.property,
          property_address: comm.property_address || 'No Property Associated',
          communications: []
        }
      }
      acc[key].communications.push(comm)
      return acc
    }, {})
  }, [filteredCommunications])

  // Sort groups: properties with recent activity first
  const sortedGroups = useMemo(() => {
    return Object.values(groupedByProperty).sort((a, b) => {
      const aLatest = new Date(a.communications[0]?.created_at || 0)
      const bLatest = new Date(b.communications[0]?.created_at || 0)
      return bLatest.getTime() - aLatest.getTime()
    })
  }, [groupedByProperty])

  const totalCount = filteredCommunications.length

  return {
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    filterProperty,
    setFilterProperty,
    filterOutcome,
    setFilterOutcome,
    filterAssignedTo,
    setFilterAssignedTo,
    filteredCommunications,
    sortedGroups,
    totalCount,
  }
}

