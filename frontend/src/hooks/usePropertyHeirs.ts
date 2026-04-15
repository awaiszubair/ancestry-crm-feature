import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Heir } from '../types/propertyDetail'

interface UsePropertyHeirsParams {
  propertyId: string | undefined
  onUpdate?: () => void
  errorDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
  }
  deleteConfirmDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      cancelText?: string
      variant: string
      onConfirm: () => void
    }) => void
  }
}

export function usePropertyHeirs(params: UsePropertyHeirsParams) {
  const { propertyId, onUpdate, errorDialog, deleteConfirmDialog } = params

  const [heirs, setHeirs] = useState<Heir[]>([])
  const [loadingHeirs, setLoadingHeirs] = useState(false)
  const [editHeirDialogOpen, setEditHeirDialogOpen] = useState(false)
  const [editingHeir, setEditingHeir] = useState<Heir | null>(null)
  const [heirFormData, setHeirFormData] = useState<any>({})
  const [heirFormErrors, setHeirFormErrors] = useState<Record<string, string>>({})
  const [savingHeir, setSavingHeir] = useState(false)
  const [deletingHeir, setDeletingHeir] = useState(false)

  const fetchHeirs = async () => {
    if (!propertyId) return
    
    try {
      setLoadingHeirs(true)
      const response = await axios.get(`${API_URL}/heirs/properties/${propertyId}/heirs/`, {
        withCredentials: true,
      })
      const heirsData = response.data.results || []
      
      // Debug: Log raw API response
      console.log('Raw API response:', response.data)
      console.log('First heir raw data:', heirsData[0])
      
      // Debug: Log to verify phone_numbers and emails are included
      console.log('Fetched heirs for property detail:', heirsData.map((h: any) => ({
        id: h.id,
        name: h.name,
        phone: h.phone,
        phone_numbers: h.phone_numbers,
        phone_numbers_type: typeof h.phone_numbers,
        phone_numbers_is_array: Array.isArray(h.phone_numbers),
        phone_numbers_count: h.phone_numbers?.length || 0,
        emails: h.emails,
        emails_type: typeof h.emails,
        emails_is_array: Array.isArray(h.emails),
        emails_count: h.emails?.length || 0
      })))
      
      // Ensure phone_numbers and emails are arrays (not undefined)
      const normalizedHeirsData = heirsData.map((h: any) => ({
        ...h,
        phone_numbers: Array.isArray(h.phone_numbers) ? h.phone_numbers : [],
        emails: Array.isArray(h.emails) ? h.emails : [],
      }))
      
      console.log('Normalized heirs data:', normalizedHeirsData.map((h: any) => ({
        id: h.id,
        name: h.name,
        phone_numbers_length: h.phone_numbers.length,
        emails_length: h.emails.length,
      })))
      
      setHeirs(normalizedHeirsData)
      onUpdate?.()
    } catch (error) {
      console.error('Error fetching heirs:', error)
    } finally {
      setLoadingHeirs(false)
    }
  }

  // Helper function to parse address into components
  const parseAddress = (address: string | null | undefined): { street: string; city: string; state: string; zip: string } => {
    if (!address) return { street: '', city: '', state: '', zip: '' }
    
    // Try to parse common address formats
    // Format: "123 Main St, City, ST 12345" or "123 Main St\nCity, ST 12345"
    const parts = address.split(/[,\n]/).map(p => p.trim()).filter(p => p)
    
    if (parts.length >= 3) {
      // Assume: street, city, state zip
      const street = parts[0]
      const city = parts[1]
      const stateZip = parts[2].trim()
      // Try to extract state and zip (e.g., "CA 90210" or "CA")
      const stateZipMatch = stateZip.match(/^([A-Z]{2})\s*(\d{5}(?:-\d{4})?)?$/)
      if (stateZipMatch) {
        return {
          street,
          city,
          state: stateZipMatch[1],
          zip: stateZipMatch[2] || ''
        }
      } else {
        // If no match, treat the whole thing as state
        return {
          street,
          city,
          state: stateZip,
          zip: ''
        }
      }
    } else if (parts.length === 2) {
      // Assume: street, city/state
      return {
        street: parts[0],
        city: parts[1],
        state: '',
        zip: ''
      }
    } else {
      // Single part - treat as street
      return {
        street: address,
        city: '',
        state: '',
        zip: ''
      }
    }
  }

  // Helper function to combine address components
  const combineAddress = (street: string, city: string, state: string, zip: string): string => {
    const parts: string[] = []
    if (street) parts.push(street)
    if (city) parts.push(city)
    if (state || zip) {
      const stateZip = [state, zip].filter(Boolean).join(' ')
      if (stateZip) parts.push(stateZip)
    }
    return parts.join(', ')
  }

  const openEditHeirDialog = (heir: Heir | null = null) => {
    if (heir) {
      // Ensure phone_numbers and emails are arrays
      const phoneNumbers = Array.isArray(heir.phone_numbers) ? heir.phone_numbers : []
      const emails = Array.isArray(heir.emails) ? heir.emails : []
      
      // Parse address into components
      const addressParts = parseAddress(heir.address)
      
      // Debug: Log what we're setting
      console.log('openEditHeirDialog - heir data:', {
        id: heir.id,
        name: heir.name,
        phone: heir.phone,
        phone_numbers: heir.phone_numbers,
        phone_numbers_is_array: Array.isArray(heir.phone_numbers),
        phone_numbers_length: phoneNumbers.length,
        emails: heir.emails,
        emails_is_array: Array.isArray(heir.emails),
        emails_length: emails.length,
      })
      
      setEditingHeir(heir)
      setHeirFormData({
        name: heir.name || '',
        relationship: heir.relationship || '',
        relationship_label: heir.relationship_label || '',
        age: heir.age || '',
        states: heir.states || '',
        address: heir.address || '',
        address_street: addressParts.street,
        address_city: addressParts.city,
        address_state: addressParts.state,
        address_zip: addressParts.zip,
        phone: heir.phone || '',
        phone_numbers: phoneNumbers,
        emails: emails,
        notes: heir.notes || '',
        percentage: heir.percentage ? (parseFloat(String(heir.percentage)) * 100).toFixed(2) : '',
        is_deceased: heir.is_deceased || false,
        contact_status: heir.contact_status ?? '',
      })
    } else {
      setEditingHeir(null)
      setHeirFormData({
        name: '',
        relationship: '',
        relationship_label: '',
        age: '',
        states: '',
        address: '',
        address_street: '',
        address_city: '',
        address_state: '',
        address_zip: '',
        phone: '',
        phone_numbers: [],
        emails: [],
        notes: '',
        percentage: '',
        is_deceased: false,
        contact_status: '',
      })
    }
    setEditHeirDialogOpen(true)
  }

  const handleHeirFormChange = (field: string, value: any) => {
    setHeirFormData((prev: any) => ({ ...prev, [field]: value }))
  }

  const handleSaveHeir = async () => {
    if (!propertyId) return
    
    try {
      setSavingHeir(true)
      setHeirFormErrors({})
      
      // Filter out empty phone numbers and prepare data
      const phone_numbers = (heirFormData.phone_numbers || [])
        .filter((pn: any) => pn.phone && pn.phone.trim())
        .map((pn: any) => ({
          id: pn.id,
          phone: pn.phone.trim(),
          is_bad: pn.is_bad || false,
          notes: pn.notes || null,
        }))
      
      // Filter out empty emails and prepare data
      const emails = (heirFormData.emails || [])
        .filter((em: any) => em.email && em.email.trim())
        .map((em: any) => ({
          id: em.id,
          email: em.email.trim().toLowerCase(),
          is_bad: em.is_bad || false,
          notes: em.notes || null,
        }))
      
      // Combine address components into single address field
      const combinedAddress = combineAddress(
        heirFormData.address_street || '',
        heirFormData.address_city || '',
        heirFormData.address_state || '',
        heirFormData.address_zip || ''
      )
      
      const dataToSend = {
        ...heirFormData,
        address: combinedAddress || null,
        percentage: heirFormData.percentage ? parseFloat(heirFormData.percentage) / 100 : null,
        age: heirFormData.age ? parseInt(heirFormData.age) : null,
        phone_numbers: phone_numbers,
        emails: emails,
      }
      
      // Remove the separate address fields from dataToSend (they're not in the backend model)
      delete dataToSend.address_street
      delete dataToSend.address_city
      delete dataToSend.address_state
      delete dataToSend.address_zip
      
      if (editingHeir) {
        await axios.put(`${API_URL}/heirs/${editingHeir.id}/`, dataToSend, {
          withCredentials: true,
        })
      } else {
        await axios.post(`${API_URL}/heirs/properties/${propertyId}/heirs/create/`, dataToSend, {
          withCredentials: true,
        })
      }
      
      setEditHeirDialogOpen(false)
      setHeirFormData({})
      await fetchHeirs()
      onUpdate?.()
    } catch (error: any) {
      console.error('Error saving heir:', error)
      if (error.response?.data) {
        const errors: Record<string, string> = {}
        Object.keys(error.response.data).forEach(key => {
          if (Array.isArray(error.response.data[key])) {
            errors[key] = error.response.data[key][0]
          } else {
            errors[key] = error.response.data[key]
          }
        })
        setHeirFormErrors(errors)
      } else {
        setHeirFormErrors({ _general: error.response?.data?.error || 'Failed to save heir' })
      }
    } finally {
      setSavingHeir(false)
    }
  }

  const handleDeleteHeir = () => {
    if (!editingHeir) return
    
    deleteConfirmDialog.openDialog({
      title: 'Delete Heir',
      description: `Are you sure you want to delete ${editingHeir.name}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setDeletingHeir(true)
          await axios.delete(`${API_URL}/heirs/${editingHeir.id}/`, {
            withCredentials: true,
          })
          setEditHeirDialogOpen(false)
          await fetchHeirs()
          onUpdate?.()
        } catch (error: any) {
          console.error('Error deleting heir:', error)
          errorDialog.openDialog({
            title: 'Error',
            description: error.response?.data?.error || 'Failed to delete heir',
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        } finally {
          setDeletingHeir(false)
        }
      }
    })
  }

  const handleDeleteHeirDirect = (heir: Heir) => {
    deleteConfirmDialog.openDialog({
      title: 'Delete Heir',
      description: `Are you sure you want to delete ${heir.name}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await axios.delete(`${API_URL}/heirs/${heir.id}/`, {
            withCredentials: true,
          })
          await fetchHeirs()
          onUpdate?.()
        } catch (error: any) {
          console.error('Error deleting heir:', error)
          errorDialog.openDialog({
            title: 'Error',
            description: error.response?.data?.error || 'Failed to delete heir',
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        }
      }
    })
  }

  useEffect(() => {
    if (propertyId) {
      fetchHeirs()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  return {
    heirs,
    loadingHeirs,
    editHeirDialogOpen,
    setEditHeirDialogOpen,
    editingHeir,
    heirFormData,
    heirFormErrors,
    savingHeir,
    deletingHeir,
    openEditHeirDialog,
    handleHeirFormChange,
    handleSaveHeir,
    handleDeleteHeir,
    handleDeleteHeirDirect,
    refetchHeirs: fetchHeirs,
  }
}

