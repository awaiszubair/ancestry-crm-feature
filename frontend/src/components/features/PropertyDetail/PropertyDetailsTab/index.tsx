import { useRef, useState, useEffect } from 'react'
import { BasicInformation } from './BasicInformation'
import { FinancialInformation } from './FinancialInformation'
import { AdditionalInformation } from './AdditionalInformation'
import { NotesSection } from './NotesSection'
import { HeirsList } from '../HeirsTab/HeirsList'
import { FamilyTreeView } from '../HeirsTab/FamilyTreeView'

import type { Note } from '@/types/propertyDetail'
import type { FilePreview } from '@/hooks/usePropertyNotes'

interface PropertyDetailsTabProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onFieldChange: (name: string, value: string | null) => void
  onFieldChangeImmediate?: (name: string, value: string | null) => Promise<void>
  formatCurrency: (value: number | null | undefined) => string
  formatDate: (dateString: string | null | undefined) => string
  states?: Array<{ code: string; name: string }>
  // Notes props
  notes: Note[]
  loadingNotes: boolean
  newNote: string
  setNewNote: (value: string) => void
  newFiles: FilePreview[]
  editingNoteContent: string
  setEditingNoteContent: (value: string) => void
  editingFiles: FilePreview[]
  removedAttachmentIds: number[]
  savingNote: boolean
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>, isEditing: boolean) => void
  onRemoveFile: (index: number, isEditing: boolean) => void
  onRemoveExistingAttachment: (attachmentId: number) => void
  onCreateNote: () => void
  onStartEdit: (note: Note) => void
  onCancelEdit: () => void
  onUpdateNote: () => void
  onDeleteNote: (noteId: number) => void
  editingNote: Note | null
  editModalOpen: boolean
  setEditModalOpen: (open: boolean) => void
  currentUser?: { email?: string; id?: number } | null
  // Heirs props
  heirs: any[]
  loadingHeirs: boolean
  apiLoading: boolean
  apiResult: { success: boolean; message?: string; error?: string; note?: string } | null
  propertyId: string | undefined
  onAddHeir: () => void
  onEditHeir: (heir: any) => void
  onDeleteHeir: (heir: any) => void
  onFetchHeirs: () => void
  onHeirUpdate: () => void
  usersList?: Array<{ id: number; name?: string; email: string }>
  newlyAddedNoteIds?: Set<number>
}

// Header is sticky top-0 with ~76px height
const HEADER_TOP = 80

export function PropertyDetailsTab({
  property,
  formData,
  editing,
  onInputChange,
  onFieldChange,
  onFieldChangeImmediate,
  formatCurrency,
  formatDate,
  states = [],
  notes,
  loadingNotes,
  newNote,
  setNewNote,
  newFiles,
  editingNoteContent,
  setEditingNoteContent,
  editingFiles,
  removedAttachmentIds,
  savingNote,
  onFileSelect,
  onRemoveFile,
  onRemoveExistingAttachment,
  onCreateNote,
  onStartEdit,
  onCancelEdit,
  onUpdateNote,
  onDeleteNote,
  heirs,
  loadingHeirs,
  apiLoading,
  apiResult,
  propertyId,
  onAddHeir,
  onEditHeir,
  onDeleteHeir,
  onFetchHeirs,
  onHeirUpdate,
  usersList = [],
  newlyAddedNoteIds = new Set(),
  editingNote,
  editModalOpen,
  setEditModalOpen,
  currentUser
}: PropertyDetailsTabProps) {
  const containerRowRef = useRef<HTMLDivElement>(null)
  const [notesTop, setNotesTop] = useState(HEADER_TOP)

  useEffect(() => {
    const updateNotesTop = () => {
      if (containerRowRef.current) {
        setNotesTop(HEADER_TOP + containerRowRef.current.offsetHeight + 12)
      }
    }
    updateNotesTop()
    const observer = new ResizeObserver(updateNotesTop)
    if (containerRowRef.current) {
      observer.observe(containerRowRef.current)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <div className="space-y-3 sm:space-y-4 pt-5">
      {/* Top row: 3 equal-height containers (sticky) */}
      <div
        ref={containerRowRef}
        className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-stretch sticky z-10 bg-background pt-4 pb-2"
        style={{ top: `${HEADER_TOP}px` }}
      >
        {/* Column 1: Owner/Address */}
        <div className="[&>div]:h-full">
          <BasicInformation
            property={property}
            formData={formData}
            editing={editing}
            onInputChange={onInputChange}
            onFieldChange={onFieldChange}
            states={states}
            dense
          />
        </div>

        {/* Column 2: Value */}
        <div className="[&>div]:h-full">
          <FinancialInformation
            property={property}
            formData={formData}
            editing={editing}
            onInputChange={onInputChange}
            formatCurrency={formatCurrency}
            formatDate={formatDate}
            dense
          />
        </div>

        {/* Column 3: Additional Information + Auction Dates */}
        <div className="[&>div]:h-full">
          <AdditionalInformation
            property={property}
            formData={formData}
            editing={editing}
            onInputChange={onInputChange}
            onFieldChange={onFieldChange}
            onFieldChangeImmediate={onFieldChangeImmediate}
            formatDate={formatDate}
            dense
          />
        </div>
      </div>

      {/* Bottom: Heirs and Notes 50/50 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div>
          <HeirsList
            property={property}
            heirs={heirs}
            loadingHeirs={loadingHeirs}
            apiLoading={apiLoading}
            apiResult={apiResult}
            onAddHeir={onAddHeir}
            onEditHeir={onEditHeir}
            onDeleteHeir={onDeleteHeir}
            onFetchHeirs={onFetchHeirs}
            onHeirUpdate={onHeirUpdate}
            dense
          />
        </div>
        <div>
          <div className="sticky" style={{ top: `${notesTop}px` }}>
          <NotesSection
            notes={notes}
            usersList={usersList}
            loadingNotes={loadingNotes}
            newNote={newNote}
            setNewNote={setNewNote}
            newFiles={newFiles}
            editingNoteContent={editingNoteContent}
            setEditingNoteContent={setEditingNoteContent}
            editingFiles={editingFiles}
            removedAttachmentIds={removedAttachmentIds}
            savingNote={savingNote}
            onFileSelect={onFileSelect}
            onRemoveFile={onRemoveFile}
            onRemoveExistingAttachment={onRemoveExistingAttachment}
            onCreateNote={onCreateNote}
            onStartEdit={onStartEdit}
            onCancelEdit={onCancelEdit}
            onUpdateNote={onUpdateNote}
            onDeleteNote={onDeleteNote}
            newlyAddedNoteIds={newlyAddedNoteIds}
            editingNote={editingNote}
            editModalOpen={editModalOpen}
            setEditModalOpen={setEditModalOpen}
            currentUser={currentUser}
          />
          </div>
        </div>
      </div>

      {/* Family Tree */}
      <FamilyTreeView
        property={property}
        heirs={heirs}
        propertyId={propertyId}
      />
    </div>
  )
}
