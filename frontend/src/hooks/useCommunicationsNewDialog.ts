import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { CommunicationHeir, CommunicationProperty } from '../types/communications'
import { getPropertyDisplayText } from '../utils/communicationsUtils'

interface UseCommunicationsNewDialogParams {
  onSuccess: () => void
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

export function useCommunicationsNewDialog(params: UseCommunicationsNewDialogParams) {
  const { onSuccess, errorDialog } = params

  const [newCommDialogOpen, setNewCommDialogOpen] = useState(false)
  const [commMode, setCommMode] = useState<'sms' | 'call'>('sms')
  const [selectedPropertyId, setSelectedPropertyId] = useState('')
  const [selectedHeirId, setSelectedHeirId] = useState('')
  const [selectedPhoneNumber, setSelectedPhoneNumber] = useState('')
  const [smsMessage, setSmsMessage] = useState('')
  const [sending, setSending] = useState(false)
  
  const [heirs, setHeirs] = useState<CommunicationHeir[]>([])
  const [loadingHeirs, setLoadingHeirs] = useState(false)
  
  const [propertySearchQuery, setPropertySearchQuery] = useState('')
  const [showPropertyDropdown, setShowPropertyDropdown] = useState(false)
  const [selectedPropertyDisplay, setSelectedPropertyDisplay] = useState('')

  const fetchPropertyHeirs = async (propertyId: string) => {
    try {
      setLoadingHeirs(true)
      const response = await axios.get(`${API_URL}/heirs/properties/${propertyId}/heirs/`, {
        withCredentials: true,
      })
      const heirsData = response.data.results || []
      // Debug: Log to see if phone_numbers are included
      console.log('Fetched heirs:', heirsData.map((h: any) => ({
        id: h.id,
        name: h.name,
        phone: h.phone,
        phone_numbers: h.phone_numbers,
        phone_numbers_count: h.phone_numbers?.length || 0
      })))
      setHeirs(heirsData)
    } catch (error) {
      console.error('Error fetching heirs:', error)
    } finally {
      setLoadingHeirs(false)
    }
  }

  useEffect(() => {
    if (selectedPropertyId && selectedPropertyId !== 'all') {
      fetchPropertyHeirs(selectedPropertyId)
    } else {
      setHeirs([])
      setSelectedHeirId('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPropertyId])

  const handleSelectProperty = (propertyId: string, property: CommunicationProperty) => {
    setSelectedPropertyId(propertyId)
    setSelectedPropertyDisplay(getPropertyDisplayText(property))
    setPropertySearchQuery('')
    setShowPropertyDropdown(false)
  }

  // Reset phone number when heir changes and auto-select if only one valid number
  useEffect(() => {
    if (!selectedHeirId) {
      setSelectedPhoneNumber('')
      return
    }
    
    const heir = heirs.find(h => h.id.toString() === selectedHeirId)
    if (!heir) {
      setSelectedPhoneNumber('')
      return
    }
    
    // Debug: Log heir data
    console.log('Auto-select phone - heir data:', {
      id: heir.id,
      name: heir.name,
      phone: heir.phone,
      phone_numbers: heir.phone_numbers,
      has_phone_numbers: !!heir.phone_numbers,
      phone_numbers_length: heir.phone_numbers?.length || 0
    })
    
    // Get all valid phone numbers (not marked as bad)
    const validPhones = (heir.phone_numbers || []).filter((pn: any) => !pn.is_bad && pn.phone && pn.phone.trim())
    
    // Check if legacy phone exists and is not marked as bad in phone_numbers
    const legacyPhoneInNumbers = heir.phone_numbers?.some((pn: any) => pn.phone === heir.phone && pn.is_bad)
    const legacyPhone = heir.phone && !legacyPhoneInNumbers && heir.phone.trim()
      ? heir.phone
      : null
    
    const allValidPhones: Array<{ phone: string; is_bad?: boolean; id?: number }> = [...validPhones]
    if (legacyPhone && !allValidPhones.some(pn => pn.phone === legacyPhone)) {
      allValidPhones.push({ phone: legacyPhone, is_bad: false })
    }
    
    console.log('Auto-select phone - all valid phones:', allValidPhones)
    
    // Auto-select if only one phone number
    if (allValidPhones.length === 1) {
      console.log('Auto-selecting phone:', allValidPhones[0].phone)
      setSelectedPhoneNumber(allValidPhones[0].phone)
    } else if (allValidPhones.length === 0) {
      setSelectedPhoneNumber('')
    }
    // If multiple, don't auto-select - let user choose
  }, [selectedHeirId, heirs])

  const handleSendSms = async () => {
    if (!selectedHeirId || !selectedPhoneNumber || !smsMessage.trim()) return

    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/send-sms/`, {
        to_number: selectedPhoneNumber,
        message: smsMessage,
        property_id: selectedPropertyId,
        heir_id: selectedHeirId,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setNewCommDialogOpen(false)
        setSmsMessage('')
        setSelectedPropertyId('')
        setSelectedHeirId('')
        setSelectedPhoneNumber('')
        onSuccess()
      }
    } catch (error: any) {
      console.error('Error sending SMS:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to send SMS',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSending(false)
    }
  }

  const handleMakeCall = async () => {
    if (!selectedHeirId || !selectedPhoneNumber) return

    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/make-call/`, {
        to_number: selectedPhoneNumber,
        property_id: selectedPropertyId,
        heir_id: selectedHeirId,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setNewCommDialogOpen(false)
        setSelectedPropertyId('')
        setSelectedHeirId('')
        setSelectedPhoneNumber('')
        onSuccess()
      }
    } catch (error: any) {
      console.error('Error making call:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to initiate call',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSending(false)
    }
  }

  return {
    newCommDialogOpen,
    setNewCommDialogOpen,
    commMode,
    setCommMode,
    selectedPropertyId,
    setSelectedPropertyId,
    selectedHeirId,
    setSelectedHeirId,
    selectedPhoneNumber,
    setSelectedPhoneNumber,
    smsMessage,
    setSmsMessage,
    sending,
    heirs,
    loadingHeirs,
    propertySearchQuery,
    setPropertySearchQuery,
    showPropertyDropdown,
    setShowPropertyDropdown,
    selectedPropertyDisplay,
    handleSelectProperty,
    handleSendSms,
    handleMakeCall,
  }
}

