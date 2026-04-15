import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Property } from '../types/properties'
import { formatNumberForInput, parseFormattedNumber, formatNumber } from '../utils/numberFormatter'

interface UsePropertiesFormParams {
  onSuccess: (newProperty?: any) => void
  errorDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
  }
}

export function usePropertiesForm(params: UsePropertiesFormParams) {
  const { onSuccess, errorDialog } = params

  const [open, setOpen] = useState(false)
  const [editingProperty, setEditingProperty] = useState<Property | null>(null)
  const [formData, setFormData] = useState<any>({})
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // List of dollar value fields that need number formatting
  const dollarValueFields = [
    'value_attom',
    'value_re_api',
    'judgment_attom',
    'estimated_equity_attom',
    'estimated_equity_re_api'
  ]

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormErrors({})
    
    // Parse formatted dollar values back to numbers before submitting
    const submitData = { ...formData }
    dollarValueFields.forEach(field => {
      if (submitData[field] !== null && submitData[field] !== undefined && submitData[field] !== '') {
        const parsed = parseFormattedNumber(String(submitData[field]))
        submitData[field] = parsed
      }
    })
    
    try {
      let newProperty = undefined
      if (editingProperty) {
        await axios.put(`${API_URL}/properties/${editingProperty.id}/update/`, submitData, {
          withCredentials: true,
        })
      } else {
        const response = await axios.post(`${API_URL}/properties/`, submitData, {
          withCredentials: true,
        })
        newProperty = response.data
      }
      setOpen(false)
      setEditingProperty(null)
      setFormData({})
      setFormErrors({})
      onSuccess(newProperty)
    } catch (error: any) {
      console.error('Error saving property:', error)
      if (error.response?.data) {
        const errors: Record<string, string> = {}
        Object.keys(error.response.data).forEach(key => {
          if (Array.isArray(error.response.data[key])) {
            errors[key] = error.response.data[key][0]
          } else {
            errors[key] = error.response.data[key]
          }
        })
        setFormErrors(errors)
      } else {
        setFormErrors({ _general: 'Error saving property. Please try again.' })
      }
    }
  }

  const handleEdit = (property: Property) => {
    setEditingProperty(property)
    // Format dollar values when editing
    const formattedData = { ...property }
    dollarValueFields.forEach(field => {
      if (formattedData[field] !== null && formattedData[field] !== undefined) {
        formattedData[field] = formatNumberForInput(formattedData[field])
      }
    })
    setFormData(formattedData)
    setOpen(true)
  }

  return {
    open,
    setOpen,
    editingProperty,
    setEditingProperty,
    formData,
    setFormData,
    formErrors,
    handleInputChange,
    handleSubmit,
    handleEdit,
  }
}

