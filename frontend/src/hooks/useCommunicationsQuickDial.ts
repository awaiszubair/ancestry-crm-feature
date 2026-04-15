import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface UseCommunicationsQuickDialParams {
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

export function useCommunicationsQuickDial(params: UseCommunicationsQuickDialParams) {
  const { onSuccess, errorDialog } = params

  const [quickDialOpen, setQuickDialOpen] = useState(false)
  const [quickDialMode, setQuickDialMode] = useState<'sms' | 'call'>('sms')
  const [quickDialPhone, setQuickDialPhone] = useState('')
  const [quickDialMessage, setQuickDialMessage] = useState('')
  const [quickDialSending, setQuickDialSending] = useState(false)

  const handleQuickDialSms = async () => {
    if (!quickDialPhone.trim() || !quickDialMessage.trim()) return

    setQuickDialSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/send-sms/`, {
        to_number: quickDialPhone,
        message: quickDialMessage,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setQuickDialOpen(false)
        setQuickDialPhone('')
        setQuickDialMessage('')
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
      setQuickDialSending(false)
    }
  }

  const handleQuickDialCall = async () => {
    if (!quickDialPhone.trim()) return

    setQuickDialSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/make-call/`, {
        to_number: quickDialPhone,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setQuickDialOpen(false)
        setQuickDialPhone('')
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
      setQuickDialSending(false)
    }
  }

  return {
    quickDialOpen,
    setQuickDialOpen,
    quickDialMode,
    setQuickDialMode,
    quickDialPhone,
    setQuickDialPhone,
    quickDialMessage,
    setQuickDialMessage,
    quickDialSending,
    handleQuickDialSms,
    handleQuickDialCall,
  }
}

