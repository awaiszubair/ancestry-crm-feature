import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { useConfirmDialog } from './useConfirmDialog'

export function useGlobalDialerLogic() {
  const errorDialog = useConfirmDialog()
  const successDialog = useConfirmDialog()

  const [twilioConfigured, setTwilioConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'sms' | 'call'>('sms')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [recentCommunications, setRecentCommunications] = useState<any[]>([])
  const [loadingRecent, setLoadingRecent] = useState(false)

  const checkTwilioConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/communications/twilio/status/`, {
        withCredentials: true,
      })
      setTwilioConfigured(response.data.is_configured)
    } catch (error) {
      console.error('Error checking Twilio config:', error)
      setTwilioConfigured(false)
    } finally {
      setLoading(false)
    }
  }

  const fetchRecentCommunications = async () => {
    try {
      setLoadingRecent(true)
      const response = await axios.get(`${API_URL}/communications/?limit=10`, {
        withCredentials: true,
      })
      setRecentCommunications(response.data.results || [])
    } catch (error) {
      console.error('Error fetching communications:', error)
    } finally {
      setLoadingRecent(false)
    }
  }

  const handleSendSms = async () => {
    if (!phoneNumber.trim() || !message.trim()) return

    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/send-sms/`, {
        to_number: phoneNumber,
        message: message,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setPhoneNumber('')
        setMessage('')
        fetchRecentCommunications()
        successDialog.openDialog({
          title: 'Success',
          description: 'SMS sent successfully!',
          confirmText: 'OK',
          onConfirm: () => {},
          variant: 'default'
        })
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
    if (!phoneNumber.trim()) return

    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/make-call/`, {
        to_number: phoneNumber,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setPhoneNumber('')
        fetchRecentCommunications()
        successDialog.openDialog({
          title: 'Success',
          description: 'Call initiated successfully!',
          confirmText: 'OK',
          onConfirm: () => {},
          variant: 'default'
        })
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

  const handleQuickDial = (comm: any) => {
    setPhoneNumber(comm.to_number || '')
    setMode(comm.communication_type === 'call' ? 'call' : 'sms')
  }

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  return {
    twilioConfigured,
    loading,
    mode,
    setMode,
    phoneNumber,
    setPhoneNumber,
    message,
    setMessage,
    sending,
    recentCommunications,
    loadingRecent,
    checkTwilioConfig,
    fetchRecentCommunications,
    handleSendSms,
    handleMakeCall,
    handleQuickDial,
    formatTimeAgo,
    errorDialog,
    successDialog
  }
}


