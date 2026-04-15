import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  id: number
  name: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
}

interface UseHeirSMSDialogParams {
  heir: Heir | null
  propertyId: string | undefined
  onSuccess?: () => void
  /** When opening the dialog, pre-select this phone number if it belongs to the heir */
  initialSelectedPhone?: string
}

export function getValidPhoneNumbers(heir: Heir | null): Array<{ phone: string; is_bad: boolean; id?: number }> {
  if (!heir) return []
  const phoneNumbers = Array.isArray(heir.phone_numbers) ? heir.phone_numbers : []
  const validPhones = phoneNumbers.filter((pn: HeirPhoneNumber) => !pn.is_bad)
  if (heir.phone) {
    const legacyInNumbers = validPhones.some((pn: HeirPhoneNumber) => pn.phone === heir.phone)
    if (!legacyInNumbers) {
      validPhones.push({ phone: heir.phone, is_bad: false })
    }
  }
  return validPhones
}

export function useHeirSMSDialog({ heir, propertyId, onSuccess, initialSelectedPhone }: UseHeirSMSDialogParams) {
  const [selectedPhoneNumber, setSelectedPhoneNumber] = useState('')
  const [smsMessage, setSmsMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [aiConfigured, setAiConfigured] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null)
  const [aiMessageType, setAiMessageType] = useState('initial')
  const [aiAutoResponseEnabled, setAiAutoResponseEnabled] = useState(false)
  const [togglingAutoResponse, setTogglingAutoResponse] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const validPhoneNumbers = getValidPhoneNumbers(heir)

  // Pre-select phone when opening: use initialSelectedPhone if valid, else first valid number
  useEffect(() => {
    if (!heir || validPhoneNumbers.length === 0) {
      setSelectedPhoneNumber('')
      return
    }
    const preferred = initialSelectedPhone && validPhoneNumbers.some((p) => p.phone === initialSelectedPhone)
      ? initialSelectedPhone
      : validPhoneNumbers[0].phone
    setSelectedPhoneNumber(preferred)
  }, [heir, validPhoneNumbers, initialSelectedPhone])

  const checkAiConfig = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/ai/config-status/`, { withCredentials: true })
      setAiConfigured(response.data.is_configured ?? response.data.configured ?? false)
    } catch {
      setAiConfigured(false)
    }
  }, [])

  const fetchAutoResponseStatus = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/api-config/`, { withCredentials: true })
      if (response.data && typeof response.data.ai_auto_response_enabled === 'boolean') {
        setAiAutoResponseEnabled(response.data.ai_auto_response_enabled)
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    checkAiConfig()
    fetchAutoResponseStatus()
  }, [checkAiConfig, fetchAutoResponseStatus])

  const toggleAutoResponse = useCallback(async () => {
    try {
      setTogglingAutoResponse(true)
      setErrorMessage(null)
      const getResponse = await axios.get(`${API_URL}/settings/api-config/`, { withCredentials: true })
      const currentConfig = getResponse.data || {}
      await axios.post(
        `${API_URL}/settings/api-config/`,
        { ...currentConfig, ai_auto_response_enabled: !aiAutoResponseEnabled },
        { withCredentials: true }
      )
      setAiAutoResponseEnabled((v) => !v)
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : 'Failed to update auto-response setting'
      setErrorMessage(message || 'Failed to update auto-response setting')
    } finally {
      setTogglingAutoResponse(false)
    }
  }, [aiAutoResponseEnabled])

  const generateAiMessage = useCallback(async () => {
    if (!heir?.id || !propertyId) return
    setAiLoading(true)
    setAiSuggestion(null)
    setErrorMessage(null)
    try {
      const response = await axios.post(
        `${API_URL}/ai/generate-message/`,
        { heir_id: heir.id, property_id: propertyId, message_type: aiMessageType },
        { withCredentials: true }
      )
      if (response.data.success && response.data.suggested_message) {
        setAiSuggestion(response.data.suggested_message)
      }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : 'Failed to generate AI message'
      setErrorMessage(message || 'Failed to generate AI message')
    } finally {
      setAiLoading(false)
    }
  }, [heir?.id, propertyId, aiMessageType])

  const useAiSuggestion = useCallback(() => {
    if (aiSuggestion) {
      setSmsMessage(aiSuggestion)
      setAiSuggestion(null)
    }
  }, [aiSuggestion])

  const handleSendSms = useCallback(async () => {
    if (!heir?.id || !selectedPhoneNumber || !smsMessage.trim() || !propertyId) return
    setSending(true)
    setErrorMessage(null)
    try {
      const response = await axios.post(
        `${API_URL}/communications/send-sms/`,
        {
          to_number: selectedPhoneNumber,
          message: smsMessage.trim(),
          property_id: propertyId,
          heir_id: String(heir.id),
        },
        { withCredentials: true }
      )
      if (response.data.success) {
        setSmsMessage('')
        setSelectedPhoneNumber(validPhoneNumbers[0]?.phone ?? '')
        onSuccess?.()
      }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : 'Failed to send SMS'
      setErrorMessage(message || 'Failed to send SMS')
    } finally {
      setSending(false)
    }
  }, [heir?.id, selectedPhoneNumber, smsMessage, propertyId, onSuccess, validPhoneNumbers])

  return {
    validPhoneNumbers,
    selectedPhoneNumber,
    setSelectedPhoneNumber,
    smsMessage,
    setSmsMessage,
    sending,
    aiConfigured,
    aiLoading,
    aiSuggestion,
    aiMessageType,
    setAiMessageType,
    aiAutoResponseEnabled,
    togglingAutoResponse,
    errorMessage,
    setErrorMessage,
    generateAiMessage,
    toggleAutoResponse,
    useAiSuggestion,
    handleSendSms,
  }
}
