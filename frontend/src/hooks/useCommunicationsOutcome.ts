import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Communication } from '../types/communications'

interface UseCommunicationsOutcomeParams {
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

export function useCommunicationsOutcome(params: UseCommunicationsOutcomeParams) {
  const { onSuccess, errorDialog } = params

  const [outcomeDialogOpen, setOutcomeDialogOpen] = useState(false)
  const [selectedCommunication, setSelectedCommunication] = useState<Communication | null>(null)
  const [outcomeValue, setOutcomeValue] = useState('')
  const [outcomeNotes, setOutcomeNotes] = useState('')
  const [savingOutcome, setSavingOutcome] = useState(false)

  const handleUpdateOutcome = async () => {
    if (!selectedCommunication || !outcomeValue) return

    setSavingOutcome(true)
    try {
      await axios.patch(`${API_URL}/communications/${selectedCommunication.id}/`, {
        outcome: outcomeValue,
        outcome_notes: outcomeNotes,
      }, {
        withCredentials: true,
      })
      
      setOutcomeDialogOpen(false)
      setSelectedCommunication(null)
      setOutcomeValue('')
      setOutcomeNotes('')
      onSuccess()
    } catch (error: any) {
      console.error('Error updating outcome:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: 'Failed to update outcome',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSavingOutcome(false)
    }
  }

  const openOutcomeDialog = (communication: Communication) => {
    setSelectedCommunication(communication)
    setOutcomeValue(communication.outcome || '')
    setOutcomeNotes(communication.outcome_notes || '')
    setOutcomeDialogOpen(true)
  }

  const handleCallFromRow = async (comm: Communication, onSuccessCallback?: () => void) => {
    if (!comm.to_number) return
    
    try {
      const response = await axios.post(`${API_URL}/communications/make-call/`, {
        to_number: comm.to_number,
        property_id: comm.property,
        heir_id: comm.heir,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        onSuccessCallback?.()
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
    }
  }

  return {
    outcomeDialogOpen,
    setOutcomeDialogOpen,
    selectedCommunication,
    outcomeValue,
    setOutcomeValue,
    outcomeNotes,
    setOutcomeNotes,
    savingOutcome,
    handleUpdateOutcome,
    openOutcomeDialog,
    handleCallFromRow,
  }
}

