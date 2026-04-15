import { useState, useRef } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface UseCommunicationPanelSendingParams {
  propertyId: number
  heirId: number | null
  heirPhone: string | undefined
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

export function useCommunicationPanelSending(params: UseCommunicationPanelSendingParams) {
  const { propertyId, heirId, heirPhone, onSuccess, errorDialog } = params
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)

  const handleSendMessage = async () => {
    if (!heirId || !messageText.trim()) return
    
    if (!heirPhone) {
      errorDialog.openDialog({
        title: 'Error',
        description: 'This heir does not have a phone number',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
      return
    }
    
    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/send-sms/`, {
        to_number: heirPhone,
        message: messageText,
        property_id: propertyId,
        heir_id: heirId,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setMessageText('')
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

  return {
    messageText,
    setMessageText,
    sending,
    textareaRef,
    handleSendMessage,
  }
}

