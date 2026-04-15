import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { formatNumberForInput, parseFormattedNumber, formatNumber } from '../utils/numberFormatter'
import { VALID_PROPERTY_STATUSES } from '../utils/propertyUtils'

const DOLLAR_VALUE_FIELDS = [
  'value_attom',
  'value_re_api',
  'judgment_attom',
  'judgment_re_api',
  'estimated_equity_attom',
  'estimated_equity_re_api',
  'estimated_other_liens'
]

function normalizeStatus(value: string | null | undefined): string {
  if (value && VALID_PROPERTY_STATUSES.includes(value as (typeof VALID_PROPERTY_STATUSES)[number])) {
    return value
  }
  return 'new'
}

interface UsePropertyPreviewFormParams {
  propertyId: number | null
  property: Record<string, unknown> | null
  onSaved?: () => void
}

export function usePropertyPreviewForm(params: UsePropertyPreviewFormParams) {
  const { propertyId, property, onSaved } = params

  const [formData, setFormData] = useState<Record<string, unknown>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!property) {
      setFormData({})
      return
    }
    const formatted: Record<string, unknown> = { ...property }
    DOLLAR_VALUE_FIELDS.forEach((field) => {
      const val = property[field]
      if (val !== null && val !== undefined) {
        formatted[field] = formatNumberForInput(val as number)
      }
    })
    setFormData(formatted)
  }, [property])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked

    if (DOLLAR_VALUE_FIELDS.includes(name) && type !== 'checkbox') {
      const formattedValue = formatNumber(value)
      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue === '' ? null : formattedValue
      }))
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : (value === '' ? null : value)
      }))
    }
  }, [])

  const saveProperty = useCallback(async () => {
    if (!propertyId) return

    try {
      setSaving(true)
      const submitData: Record<string, unknown> = { ...formData }
      DOLLAR_VALUE_FIELDS.forEach((field) => {
        const val = submitData[field]
        if (val !== null && val !== undefined && val !== '') {
          submitData[field] = parseFormattedNumber(String(val))
        }
      })
      submitData.status = normalizeStatus(submitData.status as string)

      await axios.put(`${API_URL}/properties/${propertyId}/update/`, submitData, {
        withCredentials: true
      })
      onSaved?.()
    } catch (error) {
      console.error('Error saving property from preview:', error)
      throw error
    } finally {
      setSaving(false)
    }
  }, [propertyId, formData, onSaved])

  return { formData, setFormData, handleInputChange, saveProperty, saving }
}
