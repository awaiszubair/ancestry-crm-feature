import { useNavigate } from 'react-router-dom'
import { useMemo } from 'react'
import { useConfirmDialog } from './useConfirmDialog'
import { useCommunicationsData } from './useCommunicationsData'
import { useCommunicationsFilters } from './useCommunicationsFilters'
import { useCommunicationsNewDialog } from './useCommunicationsNewDialog'
import { useCommunicationsQuickDial } from './useCommunicationsQuickDial'
import { useCommunicationsOutcome } from './useCommunicationsOutcome'
import {
  formatTimeAgo,
  getInitials,
  truncateMessage,
  getPropertyOwnerName,
  getPropertyFullAddress,
  getPropertyDisplayText,
  getOutcomeConfig,
} from '../utils/communicationsUtils'

export function useCommunicationsPageLogic() {
  const navigate = useNavigate()
  const errorDialog = useConfirmDialog()

  // Data
  const data = useCommunicationsData()

  // Filters
  const filters = useCommunicationsFilters(data.communications)

  // New Communication Dialog
  const newDialog = useCommunicationsNewDialog({
    onSuccess: () => {
      data.refetchCommunications()
    },
    errorDialog,
  })

  // Quick Dial
  const quickDial = useCommunicationsQuickDial({
    onSuccess: () => {
      data.refetchCommunications()
    },
    errorDialog,
  })

  // Outcome
  const outcome = useCommunicationsOutcome({
    onSuccess: () => {
      data.refetchCommunications()
    },
    errorDialog,
  })

  // Filtered properties for autocomplete
  const filteredProperties = useMemo(() => {
    return data.properties.filter(prop => {
      if (!newDialog.propertySearchQuery) return false
      const query = newDialog.propertySearchQuery.toLowerCase()
      const owner = getPropertyOwnerName(prop).toLowerCase()
      const address = getPropertyFullAddress(prop).toLowerCase()
      return owner.includes(query) || address.includes(query)
    }).slice(0, 10)
  }, [data.properties, newDialog.propertySearchQuery])

  // Handle call from row
  const handleCallFromRow = (comm: any) => {
    outcome.handleCallFromRow(comm, () => {
      data.refetchCommunications()
    })
  }

  return {
    // Data
    communications: data.communications,
    filteredCommunications: filters.filteredCommunications,
    sortedGroups: filters.sortedGroups,
    properties: data.properties,
    filteredProperties,
    heirs: newDialog.heirs,
    users: data.users,
    totalCount: filters.totalCount,
    
    // Loading states
    loading: data.loading,
    refreshing: data.refreshing,
    loadingMore: data.loadingMore,
    hasMore: data.hasMore,
    loadMoreCommunications: data.loadMoreCommunications,
    loadingHeirs: newDialog.loadingHeirs,
    sending: newDialog.sending,
    savingOutcome: outcome.savingOutcome,
    quickDialSending: quickDial.quickDialSending,
    
    // Config
    twilioConfigured: data.twilioConfigured,
    
    // Filters
    searchQuery: filters.searchQuery,
    setSearchQuery: filters.setSearchQuery,
    filterType: filters.filterType,
    setFilterType: filters.setFilterType,
    filterStatus: filters.filterStatus,
    setFilterStatus: filters.setFilterStatus,
    filterProperty: filters.filterProperty,
    setFilterProperty: filters.setFilterProperty,
    filterOutcome: filters.filterOutcome,
    setFilterOutcome: filters.setFilterOutcome,
    filterAssignedTo: filters.filterAssignedTo,
    setFilterAssignedTo: filters.setFilterAssignedTo,
    
    // New Communication Dialog
    newCommDialogOpen: newDialog.newCommDialogOpen,
    setNewCommDialogOpen: newDialog.setNewCommDialogOpen,
    commMode: newDialog.commMode,
    setCommMode: newDialog.setCommMode,
    selectedPropertyId: newDialog.selectedPropertyId,
    setSelectedPropertyId: newDialog.setSelectedPropertyId,
    selectedHeirId: newDialog.selectedHeirId,
    setSelectedHeirId: newDialog.setSelectedHeirId,
    selectedPhoneNumber: newDialog.selectedPhoneNumber,
    setSelectedPhoneNumber: newDialog.setSelectedPhoneNumber,
    smsMessage: newDialog.smsMessage,
    setSmsMessage: newDialog.setSmsMessage,
    
    // Property autocomplete
    propertySearchQuery: newDialog.propertySearchQuery,
    setPropertySearchQuery: newDialog.setPropertySearchQuery,
    showPropertyDropdown: newDialog.showPropertyDropdown,
    setShowPropertyDropdown: newDialog.setShowPropertyDropdown,
    selectedPropertyDisplay: newDialog.selectedPropertyDisplay,
    
    // Outcome Dialog
    outcomeDialogOpen: outcome.outcomeDialogOpen,
    setOutcomeDialogOpen: outcome.setOutcomeDialogOpen,
    selectedCommunication: outcome.selectedCommunication,
    outcomeValue: outcome.outcomeValue,
    setOutcomeValue: outcome.setOutcomeValue,
    outcomeNotes: outcome.outcomeNotes,
    setOutcomeNotes: outcome.setOutcomeNotes,
    
    // Quick Dial
    quickDialOpen: quickDial.quickDialOpen,
    setQuickDialOpen: quickDial.setQuickDialOpen,
    quickDialMode: quickDial.quickDialMode,
    setQuickDialMode: quickDial.setQuickDialMode,
    quickDialPhone: quickDial.quickDialPhone,
    setQuickDialPhone: quickDial.setQuickDialPhone,
    quickDialMessage: quickDial.quickDialMessage,
    setQuickDialMessage: quickDial.setQuickDialMessage,
    
    // Actions
    refreshCommunications: data.refreshCommunications,
    handleSelectProperty: newDialog.handleSelectProperty,
    handleSendSms: newDialog.handleSendSms,
    handleMakeCall: newDialog.handleMakeCall,
    handleQuickDialSms: quickDial.handleQuickDialSms,
    handleQuickDialCall: quickDial.handleQuickDialCall,
    handleUpdateOutcome: outcome.handleUpdateOutcome,
    openOutcomeDialog: outcome.openOutcomeDialog,
    handleCallFromRow,
    
    // Utilities
    formatTimeAgo,
    getInitials,
    truncateMessage,
    getPropertyOwnerName,
    getPropertyFullAddress,
    getPropertyDisplayText,
    getOutcomeConfig,
    
    // Dialogs
    errorDialog,
    
    // Navigation
    navigate
  }
}
