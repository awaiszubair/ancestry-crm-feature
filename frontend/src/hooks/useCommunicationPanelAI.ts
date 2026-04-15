import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface UseCommunicationPanelAIParams {
  propertyId: number
  heirId: number | null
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

export function useCommunicationPanelAI(params: UseCommunicationPanelAIParams) {
  const { propertyId, heirId, errorDialog } = params

  const [aiConfigured, setAiConfigured] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null)
  const [aiMessageType, setAiMessageType] = useState('initial')
  const [showAiPanel, setShowAiPanel] = useState(false)
  const [aiAutoResponseEnabled, setAiAutoResponseEnabled] = useState(false)
  const [togglingAutoResponse, setTogglingAutoResponse] = useState(false)

  const checkAiConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/ai/config-status/`, {
        withCredentials: true,
      })
      setAiConfigured(response.data.is_configured || response.data.configured || false)
    } catch (error) {
      console.error('Error checking AI config:', error)
      setAiConfigured(false)
    }
  }

  const fetchAutoResponseStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/api-config/`, {
        withCredentials: true,
      })
      if (response.data && typeof response.data.ai_auto_response_enabled === 'boolean') {
        setAiAutoResponseEnabled(response.data.ai_auto_response_enabled)
      }
    } catch (error) {
      console.error('Error fetching auto-response status:', error)
    }
  }

  const toggleAutoResponse = async () => {
    try {
      setTogglingAutoResponse(true)
      const getResponse = await axios.get(`${API_URL}/settings/api-config/`, {
        withCredentials: true,
      })
      const currentConfig = getResponse.data || {}
      
      const updatedConfig = {
        ...currentConfig,
        ai_auto_response_enabled: !aiAutoResponseEnabled
      }
      
      await axios.post(`${API_URL}/settings/api-config/`, updatedConfig, {
        withCredentials: true,
      })
      
      setAiAutoResponseEnabled(!aiAutoResponseEnabled)
    } catch (error: any) {
      console.error('Error toggling auto-response:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to update auto-response setting',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setTogglingAutoResponse(false)
    }
  }

  const generateAiMessage = async (messageType: string = aiMessageType) => {
    if (!heirId) return
    
    setAiLoading(true)
    setAiSuggestion(null)
    
    try {
      const response = await axios.post(`${API_URL}/ai/generate-message/`, {
        heir_id: heirId,
        property_id: propertyId,
        message_type: messageType,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setAiSuggestion(response.data.suggested_message)
      }
    } catch (error: any) {
      console.error('Error generating AI message:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to generate AI message',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setAiLoading(false)
    }
  }

  useEffect(() => {
    checkAiConfig()
    fetchAutoResponseStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    aiConfigured,
    aiLoading,
    aiSuggestion,
    aiMessageType,
    setAiMessageType,
    showAiPanel,
    setShowAiPanel,
    aiAutoResponseEnabled,
    togglingAutoResponse,
    generateAiMessage,
    toggleAutoResponse,
  useAiSuggestion: (setMessageText: (text: string) => void, textareaRef: React.RefObject<HTMLTextAreaElement | null>) => {
    if (aiSuggestion) {
      setMessageText(aiSuggestion)
      setAiSuggestion(null)
      setShowAiPanel(false)
      textareaRef.current?.focus()
    }
  },
  }
}

