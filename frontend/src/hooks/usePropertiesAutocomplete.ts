import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

export function usePropertiesAutocomplete() {
  const [autocompleteData, setAutocompleteData] = useState<Record<string, any[]>>({
    property_owner_name_attom: [],
    property_address: [],
    property_address_city: [],
    case_cause_number: []
  })
  const [autocompleteLoading, setAutocompleteLoading] = useState<Record<string, boolean>>({})
  const [showAutocomplete, setShowAutocomplete] = useState<Record<string, boolean>>({
    property_owner_name_attom: false,
    property_address: false,
    property_address_city: false,
    case_cause_number: false
  })

  const fetchAutocomplete = async (field: string, query: string = '') => {
    if (autocompleteLoading[field]) return
    
    try {
      setAutocompleteLoading(prev => ({ ...prev, [field]: true }))
      const response = await axios.get(`${API_URL}/autocomplete/`, {
        params: { field, query },
        withCredentials: true,
      })
      setAutocompleteData(prev => ({
        ...prev,
        [field]: response.data.results || []
      }))
    } catch (error) {
      console.error('Error fetching autocomplete:', error)
    } finally {
      setAutocompleteLoading(prev => ({ ...prev, [field]: false }))
    }
  }

  return {
    autocompleteData,
    autocompleteLoading,
    showAutocomplete,
    setShowAutocomplete,
    fetchAutocomplete,
  }
}

