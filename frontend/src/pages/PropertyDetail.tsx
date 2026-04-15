import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePropertyDetailLogic } from '@/hooks/usePropertyDetailLogic'
import { PropertyDetailHeader } from '@/components/features/PropertyDetail/PropertyDetailHeader'
import { PropertyDetailTabs } from '@/components/features/PropertyDetail/PropertyDetailTabs'
import { PropertyDetailsTab } from '@/components/features/PropertyDetail/PropertyDetailsTab'
import { CommunicationTab } from '@/components/features/PropertyDetail/CommunicationTab'
import { ApiEnrichmentTab } from '@/components/features/PropertyDetail/ApiEnrichmentTab'
import { ChangeLogTab } from '@/components/features/PropertyDetail/ChangeLogTab'
import { EditHeirDialog } from '@/components/features/PropertyDetail/HeirsTab/EditHeirDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

function PropertyDetail({ user }: { user: any }) {
  const logic = usePropertyDetailLogic(user)
  const [searchParams] = useSearchParams()
  const noteIdFromUrl = searchParams.get('noteId')
  const noteHighlightedRef = useRef(false)
  
  useEffect(() => {
    const propertyAddress = logic.property?.property_address
    if (propertyAddress) {
      document.title = `${propertyAddress} | Ancestry Bureau`
    } else {
      document.title = 'Property Details | Ancestry Bureau'
    }
  }, [logic.property?.property_address])

  // Handle note highlighting from URL
  useEffect(() => {
    if (noteIdFromUrl && logic.notes.length > 0 && !noteHighlightedRef.current) {
      // Check which tab the note is in - if tab param is 'notes', switch to notes tab, otherwise details
      const tabParam = searchParams.get('tab')
      const targetTab = tabParam === 'notes' ? 'notes' : 'details'
      
      // Switch to the appropriate tab if not already there
      if (logic.activeTab !== targetTab) {
        logic.setActiveTab(targetTab)
      }
      
      // Wait a bit for tab to switch and notes to render
      const highlightNote = () => {
        const noteElement = document.getElementById(`note-${noteIdFromUrl}`)
        if (noteElement) {
          noteElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
          // Use border and shadow for better visibility - ensure it's not clipped
          noteElement.style.border = '2px solid hsl(var(--primary))'
          noteElement.style.boxShadow = '0 0 0 2px hsl(var(--primary) / 0.2), 0 4px 6px -1px hsl(var(--primary) / 0.3)'
          noteElement.style.borderRadius = '0.5rem'
          noteElement.style.transition = 'all 0.3s ease'
          noteElement.style.zIndex = '10'
          noteElement.style.position = 'relative'
          noteHighlightedRef.current = true
          
          // Remove highlight after 3 seconds
          setTimeout(() => {
            noteElement.style.border = ''
            noteElement.style.boxShadow = ''
            noteElement.style.borderRadius = ''
            noteElement.style.transition = ''
            noteElement.style.zIndex = ''
            noteElement.style.position = ''
          }, 3000)
        } else {
          // If note not found yet, try again after a short delay
          setTimeout(highlightNote, 200)
        }
      }
      
      setTimeout(highlightNote, 500)
    }
    
    // Reset highlight flag when noteId changes or component unmounts
    return () => {
      if (!noteIdFromUrl) {
        noteHighlightedRef.current = false
      }
    }
  }, [noteIdFromUrl, logic.notes.length, logic.activeTab, logic.setActiveTab, searchParams])

  if (logic.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading...</div>
      </div>
    )
  }

  if (!logic.property) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Property not found</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <PropertyDetailHeader
        ownerName={logic.getOwnerName()}
        editing={logic.editing}
        saving={logic.saving}
        saveError={logic.saveError}
        onEdit={() => logic.setEditing(true)}
        onSave={logic.handleSave}
        onCancel={logic.handleCancel}
        onBack={() => logic.navigate('/properties')}
        property={logic.property}
        loadingUsers={logic.loadingUsers}
        usersList={logic.usersList}
        onStatusChange={logic.handleStatusChangeImmediate}
        onLeadTypeChange={logic.handleLeadTypeChangeImmediate}
        onAssignedToChange={logic.handleAssignedToChangeImmediate}
        onArchiveChange={logic.handleArchiveChangeImmediate}
      />

      <main className="mx-auto max-w-full px-4 sm:px-6 py-4 sm:py-8">
        <PropertyDetailTabs
          activeTab={logic.activeTab}
          onTabChange={logic.setActiveTab}
          navigation={logic.navigation}
          editing={logic.editing}
        />

        {logic.activeTab === 'details' && (
          <PropertyDetailsTab
            property={logic.property}
            formData={logic.formData}
            editing={logic.editing}
            onInputChange={logic.handleInputChange}
            onFieldChange={logic.handleFieldChange}
            onFieldChangeImmediate={logic.handleFieldChangeImmediate}
            formatCurrency={logic.formatCurrency}
            formatDate={logic.formatDate}
            states={logic.states}
            notes={logic.notes}
            loadingNotes={logic.loadingNotes}
            newNote={logic.newNote}
            setNewNote={logic.setNewNote}
            newFiles={logic.newFiles}
            editingNoteContent={logic.editingNoteContent}
            setEditingNoteContent={logic.setEditingNoteContent}
            editingFiles={logic.editingFiles}
            removedAttachmentIds={logic.removedAttachmentIds}
            savingNote={logic.savingNote}
            onFileSelect={logic.handleFileSelect}
            onRemoveFile={logic.handleRemoveFile}
            onRemoveExistingAttachment={logic.handleRemoveExistingAttachment}
            onCreateNote={logic.handleCreateNote}
            onStartEdit={logic.startEditingNote}
            onCancelEdit={logic.cancelEditingNote}
            onUpdateNote={logic.handleUpdateNote}
            onDeleteNote={logic.handleDeleteNote}
            heirs={logic.heirs}
            loadingHeirs={logic.loadingHeirs}
            apiLoading={logic.apiLoading.heirs}
            apiResult={logic.apiResults.heirs}
            propertyId={logic.propertyId}
            onAddHeir={() => logic.openEditHeirDialog(null)}
            onEditHeir={logic.openEditHeirDialog}
            onDeleteHeir={logic.handleDeleteHeirDirect}
            onFetchHeirs={() => logic.handleApiEnrichment('heirs')}
            onHeirUpdate={logic.fetchHeirs}
            usersList={logic.usersList}
            newlyAddedNoteIds={logic.newlyAddedNoteIds}
            editingNote={logic.editingNote}
            editModalOpen={logic.editModalOpen}
            setEditModalOpen={logic.setEditModalOpen}
            currentUser={user}
          />
        )}

        {logic.activeTab === 'communication' && (
          <CommunicationTab
            propertyId={logic.propertyId}
            heirs={logic.heirs}
            onHeirUpdate={logic.fetchHeirs}
          />
        )}

        {logic.activeTab === 'api' && (
          <ApiEnrichmentTab
            apiLoading={logic.apiLoading}
            apiResults={logic.apiResults}
            lastApiRunStatus={logic.lastApiRunStatus}
            onApiEnrichment={logic.handleApiEnrichment}
          />
        )}

        {logic.activeTab === 'changelog' && (
          <ChangeLogTab
            changeLogs={logic.changeLogs}
            loadingLogs={logic.loadingLogs}
          />
        )}
      </main>

      <EditHeirDialog
        open={logic.editHeirDialogOpen}
        onOpenChange={logic.setEditHeirDialogOpen}
        editingHeir={logic.editingHeir}
        heirFormData={logic.heirFormData}
        heirFormErrors={logic.heirFormErrors}
        savingHeir={logic.savingHeir}
        deletingHeir={logic.deletingHeir}
        onFormChange={logic.handleHeirFormChange}
        onSave={logic.handleSaveHeir}
        onDelete={logic.handleDeleteHeir}
      />

      <AlertDialog open={logic.deleteConfirmDialog.isOpen} onOpenChange={logic.deleteConfirmDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.deleteConfirmDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.deleteConfirmDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={logic.deleteConfirmDialog.closeDialog}>
              {logic.deleteConfirmDialog.config.cancelText}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={logic.deleteConfirmDialog.confirm}
              className={logic.deleteConfirmDialog.config.variant === 'destructive' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}
            >
              {logic.deleteConfirmDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={logic.errorDialog.isOpen} onOpenChange={logic.errorDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.errorDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.errorDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={logic.errorDialog.closeDialog}>
              {logic.errorDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default PropertyDetail

