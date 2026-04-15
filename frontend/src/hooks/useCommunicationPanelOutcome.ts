import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Communication } from '../types/communications'

interface UseCommunicationPanelOutcomeParams {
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

export function useCommunicationPanelOutcome(params: UseCommunicationPanelOutcomeParams) {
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
      await axios.put(`${API_URL}/communications/${selectedCommunication.id}/outcome/`, {
        outcome: outcomeValue,
        outcome_notes: outcomeNotes,
      }, {
        withCredentials: true,
      })
      
      setOutcomeDialogOpen(false)
      setOutcomeValue('')
      setOutcomeNotes('')
      setSelectedCommunication(null)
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
  }
}

