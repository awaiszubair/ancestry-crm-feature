import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { ChangeLog } from '../types/propertyDetail'

export function usePropertyChangeLogs(propertyId: string | undefined, onUpdate?: () => void) {
  const [changeLogs, setChangeLogs] = useState<ChangeLog[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)

  const fetchChangeLogs = async () => {
    if (!propertyId) return
    
    try {
      setLoadingLogs(true)
      const response = await axios.get(`${API_URL}/property-details/properties/${propertyId}/change-logs/`, {
        withCredentials: true,
      })
      setChangeLogs(response.data.results || [])
      onUpdate?.()
    } catch (error) {
      console.error('Error fetching change logs:', error)
    } finally {
      setLoadingLogs(false)
    }
  }

  useEffect(() => {
    if (propertyId) {
      fetchChangeLogs()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  return {
    changeLogs,
    loadingLogs,
    refetchChangeLogs: fetchChangeLogs,
  }
}

