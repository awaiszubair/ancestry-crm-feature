import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '@/config'

export interface FilterPreset {
  id: number
  name: string
  filters: Record<string, any>
  show_archived: boolean
  global_search: string
  created_at: string
  updated_at: string
}

export function useFilterPresets() {
  const [presets, setPresets] = useState<FilterPreset[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchPresets = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get(`${API_URL}/properties/filter-presets/`, {
        withCredentials: true,
      })
      setPresets(response.data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load presets')
      console.error('Error fetching presets:', err)
    } finally {
      setLoading(false)
    }
  }

  const savePreset = async (name: string, filters: Record<string, any>, archivedFilter: 'exclude' | 'all' | 'only', globalSearch: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await axios.post(
        `${API_URL}/properties/filter-presets/create/`,
        {
          name,
          filters,
          show_archived: archivedFilter !== 'exclude',
          global_search: globalSearch,
        },
        { withCredentials: true }
      )
      await fetchPresets() // Refresh list
      return response.data
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Failed to save preset'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const deletePreset = async (presetId: number) => {
    setLoading(true)
    setError(null)
    try {
      await axios.delete(`${API_URL}/properties/filter-presets/${presetId}/delete/`, {
        withCredentials: true,
      })
      await fetchPresets() // Refresh list
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Failed to delete preset'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPresets()
  }, [])

  return {
    presets,
    loading,
    error,
    fetchPresets,
    savePreset,
    deletePreset,
  }
}
