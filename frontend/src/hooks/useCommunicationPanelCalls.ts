import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface UseCommunicationPanelCallsParams {
  propertyId: number
  heirId: number | null
  heirPhone: string | undefined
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
}

export function useCommunicationPanelCalls(params: UseCommunicationPanelCallsParams) {
  const { propertyId, heirId, heirPhone, onUpdate, errorDialog } = params

  const [callInProgress, setCallInProgress] = useState(false)
  const [activeCall, setActiveCall] = useState<{ callSid: string | null; communicationId: number | null; heirName: string; phoneNumber: string } | null>(null)
  const [cancelingCall, setCancelingCall] = useState(false)

  const handleMakeCall = async () => {
    if (!heirPhone || !heirId) {
      errorDialog.openDialog({
        title: 'Error',
        description: 'No phone number available',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
      return
    }

    setCallInProgress(true)
    setActiveCall({
      callSid: null,
      communicationId: null,
      heirName: '',
      phoneNumber: heirPhone
    })

    try {
      const response = await axios.post(`${API_URL}/communications/make-call/`, {
        to_number: heirPhone,
        property_id: propertyId,
        heir_id: heirId,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setActiveCall(prev => prev ? {
          ...prev,
          callSid: response.data.call_sid,
          communicationId: response.data.communication_id
        } : null)
        onUpdate?.()
        
        setTimeout(() => {
          setCallInProgress(false)
          setActiveCall(null)
        }, 30000)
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
      setCallInProgress(false)
      setActiveCall(null)
    }
  }

  const handleCancelCall = async () => {
    if (!activeCall) return

    setCancelingCall(true)
    try {
      const response = await axios.post(`${API_URL}/twilio/cancel-call/`, {
        call_sid: activeCall.callSid,
        communication_id: activeCall.communicationId
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setCallInProgress(false)
        setActiveCall(null)
        onUpdate?.()
      }
    } catch (error) {
      console.error('Error canceling call:', error)
      setCallInProgress(false)
      setActiveCall(null)
    } finally {
      setCancelingCall(false)
    }
  }

  const handleCloseCallDialog = () => {
    setCallInProgress(false)
    setActiveCall(null)
  }

  return {
    callInProgress,
    activeCall,
    cancelingCall,
    handleMakeCall,
    handleCancelCall,
    handleCloseCallDialog,
  }
}

