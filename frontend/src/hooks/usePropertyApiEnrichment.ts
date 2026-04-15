import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { ApiResult } from '../types/propertyDetail'

interface UsePropertyApiEnrichmentParams {
  propertyId: string | undefined
  onSuccess?: () => void
  onHeirUpdate?: () => void
}

interface ApiLastRunStatus {
  success: boolean
  error_message?: string | null
  last_run_at: string
  changed_by_email?: string | null
  changed_by_name?: string | null
}

export function usePropertyApiEnrichment(params: UsePropertyApiEnrichmentParams) {
  const { propertyId, onSuccess, onHeirUpdate } = params

  const [apiLoading, setApiLoading] = useState({
    attom: false,
    reapi: false,
    doxpop: false,
    enformion: false,
    heirs: false
  })
  const [apiResults, setApiResults] = useState<Record<string, ApiResult | null>>({
    attom: null,
    reapi: null,
    doxpop: null,
    enformion: null,
    heirs: null
  })
  const [lastApiRunStatus, setLastApiRunStatus] = useState<Record<string, ApiLastRunStatus | null>>({
    attom: null,
    reapi: null,
    doxpop: null,
    enformion: null
  })

  const handleApiEnrichment = async (apiName: string) => {
    if (!propertyId) return
    
    try {
      setApiLoading(prev => ({ ...prev, [apiName]: true }))
      setApiResults(prev => ({ ...prev, [apiName]: null }))
      
      const endpoint = apiName === 'heirs' 
        ? `${API_URL}/heirs/properties/${propertyId}/heirs/enrich/`
        : `${API_URL}/enrichment/properties/${propertyId}/enrich/${apiName}/`
      
      const response = await axios.post(endpoint, {}, {
        withCredentials: true,
      })
      
      setApiResults(prev => ({ ...prev, [apiName]: response.data }))
      
      // Clear result after 5 seconds so last run status can show
      setTimeout(() => {
        setApiResults(prev => ({ ...prev, [apiName]: null }))
      }, 5000)
      
      // Refresh last run status after API call (with a small delay to ensure change log is saved)
      if (apiName !== 'heirs') {
        setTimeout(() => {
          fetchLastApiRunStatus()
        }, 1000)
      }
      
      if (response.data.success) {
        onSuccess?.()
        if (apiName === 'heirs') {
          onHeirUpdate?.()
        }
      }
    } catch (error: any) {
      console.error(`Error enriching with ${apiName}:`, error)
      let errorMessage = `Failed to enrich with ${apiName}`
      if (error.response?.data) {
        if (typeof error.response.data === 'string') {
          errorMessage = error.response.data
        } else if (error.response.data.error) {
          errorMessage = error.response.data.error
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message
        } else if (error.response.data.detail) {
          errorMessage = error.response.data.detail
        }
      }
      setApiResults(prev => ({ 
        ...prev, 
        [apiName]: {
          success: false,
          error: errorMessage
        }
      }))
      
      // Refresh last run status after failed API call too
      if (apiName !== 'heirs') {
        setTimeout(() => {
          fetchLastApiRunStatus()
        }, 1000)
      }
    } finally {
      setApiLoading(prev => ({ ...prev, [apiName]: false }))
    }
  }

  const fetchLastApiRunStatus = async () => {
    if (!propertyId) return
    
    try {
      const response = await axios.get(`${API_URL}/property-details/properties/${propertyId}/last-api-run-status/`, {
        withCredentials: true,
      })
      console.log('Last API run status fetched:', response.data)
      setLastApiRunStatus(response.data)
    } catch (error) {
      console.error('Error fetching last API run status:', error)
      if (error && typeof error === 'object' && 'response' in error) {
        console.error('Error response:', (error as any).response?.data)
      }
    }
  }

  useEffect(() => {
    if (propertyId) {
      fetchLastApiRunStatus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  return {
    apiLoading,
    apiResults,
    lastApiRunStatus,
    handleApiEnrichment,
    refetchLastApiRunStatus: fetchLastApiRunStatus,
  }
}

