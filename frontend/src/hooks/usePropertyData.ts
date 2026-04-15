import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import type { Property } from '../types/properties'
import { formatNumberForInput, parseFormattedNumber, formatNumber } from '../utils/numberFormatter'
import { VALID_PROPERTY_STATUSES } from '../utils/propertyUtils'

interface UsePropertyDataParams {
  onPropertyUpdate?: () => void
}

export function usePropertyData(params: UsePropertyDataParams = {}) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { onPropertyUpdate } = params

  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState<Property>({} as Property)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // List of dollar value fields that need number formatting
  const dollarValueFields = [
    'value_attom',
    'value_re_api',
    'judgment_attom',
    'judgment_re_api',
    'estimated_equity_attom',
    'estimated_equity_re_api',
    'estimated_other_liens'
  ]

  const fetchProperty = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/properties/${id}/`, {
        withCredentials: true,
      })
      setProperty(response.data)
      // Format dollar values when loading property data
      const formattedData = { ...response.data }
      dollarValueFields.forEach(field => {
        if (formattedData[field] !== null && formattedData[field] !== undefined) {
          formattedData[field] = formatNumberForInput(formattedData[field])
        }
      })
      setFormData(formattedData)
      onPropertyUpdate?.()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
      } else if (error.response?.status === 404) {
        navigate('/properties')
      } else {
        console.error('Error fetching property:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleFieldChange = (name: string, value: string | null) => {
    setFormData(prev => ({
      ...prev,
      [name]: value === '' ? null : value
    }))
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    
    // Handle dollar value fields with formatting
    if (dollarValueFields.includes(name) && type !== 'checkbox') {
      // Format the value for display (add thousand separators)
      const formattedValue = formatNumber(value)
      setFormData(prev => ({
        ...prev,
        [name]: formattedValue === '' ? null : formattedValue
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : (value === '' ? null : value)
      }))
    }
  }

  const handleStatusChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      status: value === '__none__' ? null : value
    }))
  }

  const handleAssignedToChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      assigned_to: value === '__unassigned__' || value === 'null' ? null : parseInt(value)
    }))
  }

  // Normalize status so we never send old/invalid values (backend only accepts current choices)
  const normalizeStatus = (value: string | null | undefined): string => {
    if (value && VALID_PROPERTY_STATUSES.includes(value as typeof VALID_PROPERTY_STATUSES[number])) {
      return value
    }
    return 'new'
  }

  // Immediate save handlers for status and assigned_to (always active)
  const handleStatusChangeImmediate = async (value: string) => {
    if (!id) return
    
    const newStatus = normalizeStatus(value === '__none__' ? null : value)
    
    try {
      setSaving(true)
      await axios.put(`${API_URL}/properties/${id}/update/`, {
        status: newStatus
      }, {
        withCredentials: true,
      })
      
      // Update formData and property
      setFormData(prev => ({ ...prev, status: newStatus }))
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error('Error updating status:', error)
      if (error.response?.data) {
        console.error('Backend validation errors:', error.response.data)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleLeadTypeChangeImmediate = async (value: string) => {
    if (!id) return

    const newLeadType = value === '__none__' ? null : value

    try {
      setSaving(true)
      await axios.put(`${API_URL}/properties/${id}/update/`, {
        lead_type: newLeadType
      }, {
        withCredentials: true,
      })

      setFormData(prev => ({ ...prev, lead_type: newLeadType }))
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error('Error updating lead_type:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleAssignedToChangeImmediate = async (userIds: number[]) => {
    if (!id) return
    
    try {
      setSaving(true)
      await axios.put(`${API_URL}/properties/${id}/update/`, {
        assigned_to: userIds
      }, {
        withCredentials: true,
      })
      
      // Update formData and property
      setFormData(prev => ({ ...prev, assigned_to: userIds }))
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error('Error updating assigned_to:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleFieldChangeImmediate = async (name: string, value: string | null) => {
    if (!id) return

    try {
      setSaving(true)
      await axios.put(`${API_URL}/properties/${id}/update/`, {
        [name]: value || null,
      }, {
        withCredentials: true,
      })
      setFormData(prev => ({ ...prev, [name]: value || null }))
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error(`Error updating ${name}:`, error)
    } finally {
      setSaving(false)
    }
  }

  const handleArchiveChangeImmediate = async (archived: boolean) => {
    if (!id) return
    
    try {
      setSaving(true)
      await axios.put(`${API_URL}/properties/${id}/update/`, {
        archived,
      }, {
        withCredentials: true,
      })
      setFormData(prev => ({ ...prev, archived }))
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error('Error updating archived:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async () => {
    if (!id) return
    
    try {
      setSaving(true)
      setSaveError('')
      
      // Parse formatted dollar values back to numbers before submitting
      const submitData = { ...formData }
      dollarValueFields.forEach(field => {
        if (submitData[field] !== null && submitData[field] !== undefined && submitData[field] !== '') {
          const parsed = parseFormattedNumber(String(submitData[field]))
          submitData[field] = parsed
        }
      })
      // Normalize status so we never send old/invalid values (backend only accepts current choices)
      submitData.status = normalizeStatus(submitData.status)
      
      await axios.put(`${API_URL}/properties/${id}/update/`, submitData, {
        withCredentials: true,
      })
      setEditing(false)
      setSaveError('')
      await fetchProperty()
      onPropertyUpdate?.()
    } catch (error: any) {
      console.error('Error saving property:', error)
      if (error.response?.data) {
        const errorMsg = typeof error.response.data === 'string' 
          ? error.response.data 
          : Object.values(error.response.data).flat().join(', ')
        setSaveError(errorMsg)
      } else {
        setSaveError('Error saving property. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    // Format dollar values when canceling
    const resetData = property || ({} as Property)
    const formattedData = { ...resetData }
    dollarValueFields.forEach(field => {
      if (formattedData[field] !== null && formattedData[field] !== undefined) {
        formattedData[field] = formatNumberForInput(formattedData[field])
      }
    })
    setFormData(formattedData as Property)
    setEditing(false)
    setSaveError('')
  }

  useEffect(() => {
    if (id) {
      fetchProperty()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return {
    property,
    loading,
    editing,
    setEditing,
    formData,
    setFormData,
    saving,
    saveError,
    handleFieldChange,
    handleInputChange,
    handleStatusChange,
    handleAssignedToChange,
    handleStatusChangeImmediate,
    handleLeadTypeChangeImmediate,
    handleAssignedToChangeImmediate,
    handleFieldChangeImmediate,
    handleArchiveChangeImmediate,
    handleSave,
    handleCancel,
    refetchProperty: fetchProperty,
    propertyId: id,
  }
}

