import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useConfirmDialog } from './useConfirmDialog'
import { usePropertyData } from './usePropertyData'
import { usePropertyTabs } from './usePropertyTabs'
import { usePropertyChangeLogs } from './usePropertyChangeLogs'
import { usePropertyNotes } from './usePropertyNotes'
import { usePropertyHeirs } from './usePropertyHeirs'
import { usePropertyApiEnrichment } from './usePropertyApiEnrichment'
import { usePropertyUsers } from './usePropertyUsers'
import { usePropertyStates } from './usePropertyStates'
import { usePropertyNavigation } from './usePropertyNavigation'
import {
  formatCurrency,
  formatDate,
  getStatusColor,
  getStatusLabel,
} from '../utils/propertyUtils'

const toTitleCase = (str: string | null | undefined): string => {
  if (!str) return ''
  return str.toLowerCase().split(' ').map(word => {
    return word.charAt(0).toUpperCase() + word.slice(1)
  }).join(' ')
}

export function usePropertyDetailLogic(user: any) {
  const navigate = useNavigate()
  const deleteConfirmDialog = useConfirmDialog()
  const errorDialog = useConfirmDialog()

  // Tabs
  const tabs = usePropertyTabs()

  // Property data
  const propertyData = usePropertyData({
    onPropertyUpdate: () => {
      changeLogs.refetchChangeLogs()
    }
  })

  // Change logs
  const changeLogs = usePropertyChangeLogs(propertyData.propertyId, () => {})

  // Notes
  const notes = usePropertyNotes({
    currentUser: user,
    propertyId: propertyData.propertyId,
    onUpdate: () => {
      changeLogs.refetchChangeLogs()
    },
    errorDialog,
    deleteConfirmDialog,
  })

  // Heirs
  const heirs = usePropertyHeirs({
    propertyId: propertyData.propertyId,
    onUpdate: () => {},
    errorDialog,
    deleteConfirmDialog,
  })

  // API Enrichment
  const apiEnrichment = usePropertyApiEnrichment({
    propertyId: propertyData.propertyId,
    onSuccess: () => {
      propertyData.refetchProperty()
      changeLogs.refetchChangeLogs()
    },
    onHeirUpdate: () => {
      heirs.refetchHeirs()
    },
  })

  // Users
  const users = usePropertyUsers()

  // States
  const { states } = usePropertyStates()

  // Navigation
  const navigation = usePropertyNavigation(propertyData.propertyId, propertyData.editing)

  // Utility functions
  const getOwnerName = (): string => {
    const ownerName = propertyData.property?.property_owner_name_attom || 
                     propertyData.property?.property_owner_name_re_api || 
                     'Property Details'
    if (ownerName === 'Property Details') return ownerName
    
    let cleaned = ownerName
      .replace(/\bEstate\s+Of\b/gi, '')
      .replace(/\bDeceased\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
    
    return toTitleCase(cleaned)
  }

  // Update change logs when property is saved
  const handleSaveWithUpdate = async () => {
    await propertyData.handleSave()
    changeLogs.refetchChangeLogs()
  }

  // Refresh data when tab changes
  useEffect(() => {
    if (!propertyData.propertyId) return

    switch (tabs.activeTab) {
      case 'details':
        // Refresh property data when Details tab is opened
        propertyData.refetchProperty()
        break
      case 'heirs':
        // Refresh heirs when Heirs tab is opened
        heirs.refetchHeirs()
        break
      case 'api':
        // Refresh last API run status when API Enrichment tab is opened
        apiEnrichment.refetchLastApiRunStatus()
        break
      case 'notes':
        // Refresh notes when Notes tab is opened
        notes.refetchNotes()
        break
      case 'changelog':
        // Refresh change logs when Change Log tab is opened
        changeLogs.refetchChangeLogs()
        break
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs.activeTab, propertyData.propertyId])

  return {
    // Data
    property: propertyData.property,
    changeLogs: changeLogs.changeLogs,
    notes: notes.notes,
    heirs: heirs.heirs,
    usersList: users.usersList,
    states,
    
    // Loading states
    loading: propertyData.loading,
    loadingLogs: changeLogs.loadingLogs,
    loadingNotes: notes.loadingNotes,
    loadingHeirs: heirs.loadingHeirs,
    loadingUsers: users.loadingUsers,
    saving: propertyData.saving,
    savingNote: notes.savingNote,
    savingHeir: heirs.savingHeir,
    deletingHeir: heirs.deletingHeir,
    
    // Form states
    formData: propertyData.formData,
    setFormData: propertyData.setFormData,
    editing: propertyData.editing,
    setEditing: propertyData.setEditing,
    saveError: propertyData.saveError,
    
    // Tab states
    activeTab: tabs.activeTab,
    setActiveTab: tabs.setActiveTab,
    heirsSubTab: tabs.heirsSubTab,
    setHeirsSubTab: tabs.setHeirsSubTab,
    
    // Heir states
    editHeirDialogOpen: heirs.editHeirDialogOpen,
    setEditHeirDialogOpen: heirs.setEditHeirDialogOpen,
    editingHeir: heirs.editingHeir,
    heirFormData: heirs.heirFormData,
    heirFormErrors: heirs.heirFormErrors,
    
    // API states
    apiLoading: apiEnrichment.apiLoading,
    apiResults: apiEnrichment.apiResults,
    lastApiRunStatus: apiEnrichment.lastApiRunStatus,
    
    // Note states
    newNote: notes.newNote,
    setNewNote: notes.setNewNote,
    newFiles: notes.newFiles,
    editingNoteId: notes.editingNoteId,
    editingNoteContent: notes.editingNoteContent,
    setEditingNoteContent: notes.setEditingNoteContent,
    editingFiles: notes.editingFiles,
    removedAttachmentIds: notes.removedAttachmentIds,
    
    // Actions
    handleFieldChange: propertyData.handleFieldChange,
    handleFieldChangeImmediate: propertyData.handleFieldChangeImmediate,
    handleInputChange: propertyData.handleInputChange,
    handleStatusChange: propertyData.handleStatusChange,
    handleAssignedToChange: propertyData.handleAssignedToChange,
    handleStatusChangeImmediate: propertyData.handleStatusChangeImmediate,
    handleLeadTypeChangeImmediate: propertyData.handleLeadTypeChangeImmediate,
    handleAssignedToChangeImmediate: propertyData.handleAssignedToChangeImmediate,
    handleArchiveChangeImmediate: propertyData.handleArchiveChangeImmediate,
    handleSave: handleSaveWithUpdate,
    handleCancel: propertyData.handleCancel,
    handleApiEnrichment: apiEnrichment.handleApiEnrichment,
    openEditHeirDialog: heirs.openEditHeirDialog,
    handleHeirFormChange: heirs.handleHeirFormChange,
    handleSaveHeir: heirs.handleSaveHeir,
    handleDeleteHeir: heirs.handleDeleteHeir,
    handleDeleteHeirDirect: heirs.handleDeleteHeirDirect,
    handleFileSelect: notes.handleFileSelect,
    handleRemoveFile: notes.handleRemoveFile,
    handleRemoveExistingAttachment: notes.handleRemoveExistingAttachment,
    handleCreateNote: notes.handleCreateNote,
    handleUpdateNote: notes.handleUpdateNote,
    handleDeleteNote: notes.handleDeleteNote,
    startEditingNote: notes.startEditingNote,
    cancelEditingNote: notes.cancelEditingNote,
    newlyAddedNoteIds: notes.newlyAddedNoteIds,
    editingNote: notes.editingNote,
    editModalOpen: notes.editModalOpen,
    setEditModalOpen: notes.setEditModalOpen,
    fetchHeirs: heirs.refetchHeirs,

    // Utilities
    formatCurrency,
    formatDate,
    getOwnerName,
    getStatusColor,
    getStatusLabel,
    
    // Dialogs
    deleteConfirmDialog,
    errorDialog,
    
    // Navigation
    navigate,
    propertyId: propertyData.propertyId,
    navigation,
  }
}
