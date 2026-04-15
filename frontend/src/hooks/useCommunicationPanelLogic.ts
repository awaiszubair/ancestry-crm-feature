import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { useConfirmDialog } from './useConfirmDialog'
import { useCommunicationPanelMessages } from './useCommunicationPanelMessages'
import { useCommunicationPanelAI } from './useCommunicationPanelAI'
import { useCommunicationPanelCalls } from './useCommunicationPanelCalls'
import { useCommunicationPanelSending } from './useCommunicationPanelSending'
import { useCommunicationPanelOutcome } from './useCommunicationPanelOutcome'
import {
  formatTime,
  formatDate,
  getInitials,
  getLastContactedText,
} from '../utils/communicationPanelUtils'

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
  relationship?: string
  relationship_label?: string
  contact_status?: string
  last_contacted_at?: string
  latest_communication_date?: string
  [key: string]: any
}

export function useCommunicationPanelLogic(propertyId: number, heirs: Heir[], onHeirUpdate?: () => void, initialHeirId?: number) {
  const errorDialog = useConfirmDialog() as {
    isOpen: boolean
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
    closeDialog: () => void
    config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }
  }

  const [twilioConfigured, setTwilioConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedHeir, setSelectedHeir] = useState<Heir | null>(null)
  const [selectedPhoneNumber, setSelectedPhoneNumber] = useState<string>('')
  const [bulkRVMDialogOpen, setBulkRVMDialogOpen] = useState(false)

  // Messages
  const messages = useCommunicationPanelMessages({
    heirId: selectedHeir?.id || null,
    onUpdate: () => {
      if (onHeirUpdate) onHeirUpdate()
    },
  })

  // AI
  const ai = useCommunicationPanelAI({
    propertyId,
    heirId: selectedHeir?.id || null,
    errorDialog,
  })

  // Helper to get all valid phone numbers from heir
  const getAllValidPhoneNumbers = (heir: Heir | null): Array<{ phone: string; is_bad: boolean; id?: number }> => {
    if (!heir) return []

    const validPhones: Array<{ phone: string; is_bad: boolean; id?: number }> = []

    // Get valid numbers from phone_numbers array
    if (heir.phone_numbers && heir.phone_numbers.length > 0) {
      const validNumbers = heir.phone_numbers.filter(pn => !pn.is_bad && pn.phone && pn.phone.trim())
      validPhones.push(...validNumbers)
    }

    // Add legacy phone if it exists and isn't marked as bad
    if (heir.phone) {
      const isBadInNumbers = heir.phone_numbers?.some(pn => pn.phone === heir.phone && pn.is_bad)
      if (!isBadInNumbers && !validPhones.some(pn => pn.phone === heir.phone)) {
        validPhones.push({ phone: heir.phone, is_bad: false })
      }
    }

    return validPhones
  }

  // Helper to get first valid phone number from heir (for backward compatibility)
  const getValidPhoneNumber = (heir: Heir | null): string | undefined => {
    const validPhones = getAllValidPhoneNumbers(heir)
    return validPhones.length > 0 ? validPhones[0].phone : undefined
  }

  // Get the phone number to use (selected or first valid)
  const getPhoneNumberToUse = (): string | undefined => {
    if (selectedPhoneNumber) {
      return selectedPhoneNumber
    }
    return getValidPhoneNumber(selectedHeir)
  }

  // Calls
  const calls = useCommunicationPanelCalls({
    propertyId,
    heirId: selectedHeir?.id || null,
    heirPhone: getPhoneNumberToUse(),
    onUpdate: () => {
      messages.refetchMessages()
      if (onHeirUpdate) onHeirUpdate()
    },
    errorDialog,
  })

  // Sending
  const sending = useCommunicationPanelSending({
    propertyId,
    heirId: selectedHeir?.id || null,
    heirPhone: getPhoneNumberToUse(),
    onSuccess: () => {
      messages.refetchMessages()
      if (onHeirUpdate) onHeirUpdate()
    },
    errorDialog,
  })

  // Outcome
  const outcome = useCommunicationPanelOutcome({
    onSuccess: () => {
      messages.refetchMessages()
      if (onHeirUpdate) onHeirUpdate()
    },
    errorDialog,
  })

  const handleSendBulkRVM = async (heirIds: number[], voiceId: string, messageTemplate: string) => {
    try {
      const response = await axios.post(`${API_URL}/communications/bulk-ai-voicemail/`, {
        heir_ids: heirIds,
        voice_id: voiceId,
        message_template: messageTemplate
      }, {
        withCredentials: true,
      })

      console.log("RVM Drop Results:", response.data)

      // If any failed, alert the user but don't crash
      if (response.data.failed_count > 0) {
        errorDialog.openDialog({
          title: 'Partial Success',
          description: `Successfully sent ${response.data.success_count} voicemails, but ${response.data.failed_count} failed. See console for details.`,
          confirmText: 'Okay',
          onConfirm: errorDialog.closeDialog,
          variant: 'warning'
        })
      }

      // Refresh the communications list so the new "Sending" records appear
      messages.refetchMessages()
      if (onHeirUpdate) onHeirUpdate()

    } catch (error: any) {
      console.error("Failed to drop RVMs:", error)
      errorDialog.openDialog({
        title: 'Error Dropping Voicemails',
        description: error.response?.data?.error || 'An unexpected error occurred while connecting to Drop Cowboy.',
        confirmText: 'Close',
        onConfirm: errorDialog.closeDialog,
        variant: 'destructive'
      })
    }
  }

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

  // Auto-select heir when heirs are loaded and no heir is selected
  useEffect(() => {
    if (heirs.length > 0 && !selectedHeir && !loading) {
      if (initialHeirId) {
        const targetHeir = heirs.find(h => h.id === initialHeirId)
        if (targetHeir) {
          console.log('Auto-selecting heir with initialHeirId:', {
            id: targetHeir.id,
            name: targetHeir.name,
            phone: targetHeir.phone,
            phone_numbers: targetHeir.phone_numbers,
            phone_numbers_count: targetHeir.phone_numbers?.length || 0
          })
          setSelectedHeir(targetHeir)
          return
        }
      }
      const firstHeir = heirs[0]
      console.log('Auto-selecting first heir:', {
        id: firstHeir.id,
        name: firstHeir.name,
        phone: firstHeir.phone,
        phone_numbers: firstHeir.phone_numbers,
        phone_numbers_count: firstHeir.phone_numbers?.length || 0
      })
      setSelectedHeir(firstHeir)
    }
  }, [heirs, selectedHeir, loading, initialHeirId])

  useEffect(() => {
    checkTwilioConfig()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectHeir = (heir: Heir) => {
    console.log('Selecting heir:', {
      id: heir.id,
      name: heir.name,
      phone: heir.phone,
      phone_numbers: heir.phone_numbers,
      phone_numbers_count: heir.phone_numbers?.length || 0,
      valid_phone: getValidPhoneNumber(heir)
    })
    setSelectedHeir(heir)

    // Auto-select first valid phone number
    const validPhones = getAllValidPhoneNumbers(heir)
    if (validPhones.length > 0) {
      setSelectedPhoneNumber(validPhones[0].phone)
    } else {
      setSelectedPhoneNumber('')
    }

    sending.setMessageText('')
    ai.setShowAiPanel(false)
  }

  // Update selected phone number when heir changes (if not already set)
  useEffect(() => {
    if (selectedHeir) {
      const validPhones = getAllValidPhoneNumbers(selectedHeir)
      // If current selection is not valid or empty, auto-select first
      if (!selectedPhoneNumber || !validPhones.some(pn => pn.phone === selectedPhoneNumber)) {
        if (validPhones.length > 0) {
          setSelectedPhoneNumber(validPhones[0].phone)
        } else {
          setSelectedPhoneNumber('')
        }
      }
    } else {
      setSelectedPhoneNumber('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHeir])

  const useAiSuggestion = () => {
    ai.useAiSuggestion(sending.setMessageText, sending.textareaRef)
  }

  return {
    // State
    twilioConfigured,
    loading,
    selectedHeir,
    selectedPhoneNumber,
    setSelectedPhoneNumber,
    getAllValidPhoneNumbers,
    communications: messages.communications,
    loadingComms: messages.loadingComms,
    loadingMore: messages.loadingMore,
    hasMore: messages.hasMore,
    searchQuery: messages.searchQuery,
    messageText: sending.messageText,
    sending: sending.sending,
    outcomeDialogOpen: outcome.outcomeDialogOpen,
    selectedCommunication: outcome.selectedCommunication,
    outcomeValue: outcome.outcomeValue,
    outcomeNotes: outcome.outcomeNotes,
    savingOutcome: outcome.savingOutcome,
    callInProgress: calls.callInProgress,
    activeCall: calls.activeCall,
    cancelingCall: calls.cancelingCall,
    aiConfigured: ai.aiConfigured,
    aiLoading: ai.aiLoading,
    aiSuggestion: ai.aiSuggestion,
    aiMessageType: ai.aiMessageType,
    showAiPanel: ai.showAiPanel,
    aiAutoResponseEnabled: ai.aiAutoResponseEnabled,
    togglingAutoResponse: ai.togglingAutoResponse,
    groupedMessages: messages.groupedMessages,
    bulkRVMDialogOpen,
    setBulkRVMDialogOpen,

    // Refs
    messagesEndRef: messages.messagesEndRef,
    textareaRef: sending.textareaRef,

    // Setters
    setMessageText: sending.setMessageText,
    setOutcomeDialogOpen: outcome.setOutcomeDialogOpen,
    setOutcomeValue: outcome.setOutcomeValue,
    setOutcomeNotes: outcome.setOutcomeNotes,
    setAiMessageType: ai.setAiMessageType,
    setShowAiPanel: ai.setShowAiPanel,

    // Handlers
    handleSelectHeir,
    handleSendMessage: sending.handleSendMessage,
    handleMakeCall: calls.handleMakeCall,
    handleCancelCall: calls.handleCancelCall,
    handleCloseCallDialog: calls.handleCloseCallDialog,
    handleUpdateOutcome: outcome.handleUpdateOutcome,
    openOutcomeDialog: outcome.openOutcomeDialog,
    generateAiMessage: ai.generateAiMessage,
    useAiSuggestion,
    loadMoreMessages: messages.loadMoreMessages,
    setSearchQuery: messages.setSearchQuery,
    toggleAutoResponse: ai.toggleAutoResponse,
    handleSendBulkRVM,

    // Utilities
    formatTime,
    formatDate,
    getInitials,
    getLastContactedText: (heir: Heir) => getLastContactedText(heir.last_contacted_at),

    // Dialogs
    errorDialog: {
      isOpen: errorDialog.isOpen,
      openDialog: errorDialog.openDialog,
      closeDialog: errorDialog.closeDialog,
      config: errorDialog.config,
    }
  }
}
