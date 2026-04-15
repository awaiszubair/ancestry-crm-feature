import { useState } from 'react'
import { Loader2, PenSquare, X } from 'lucide-react'
import { AddNoteForm } from '../NotesTab/AddNoteForm'
import { EmptyNotesState } from '../NotesTab/EmptyNotesState'
import { Button } from '@/components/ui/button'
import { NotesActivityFeed } from './NotesActivityFeed'
import { EditNoteModal } from '../NotesTab/EditNoteModal'
import type { Note } from '@/types/propertyDetail'
import type { FilePreview } from '@/hooks/usePropertyNotes'

interface NotesSectionProps {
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
  usersList?: Array<{ id: number; name?: string; email: string }>
  newlyAddedNoteIds?: Set<number>
  editingNote: Note | null
  editModalOpen: boolean
  setEditModalOpen: (open: boolean) => void
  currentUser?: { email?: string; id?: number } | null
}

export function NotesSection({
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
  usersList = [],
  newlyAddedNoteIds = new Set(),
  editingNote,
  editModalOpen,
  setEditModalOpen,
  currentUser
}: NotesSectionProps) {
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const handleCreateNote = () => {
    onCreateNote()
    setShowNoteInput(false)
  }

  return (
    <div className="border rounded-lg p-3 relative flex flex-col max-h-[calc(100vh-8rem)]">
      <div className="absolute -top-3 left-3 bg-background px-2 flex items-center gap-1.5 z-10">
        <h2 className="text-sm font-semibold">Notes</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowNoteInput(!showNoteInput)}
          className="h-6 w-6"
          title={showNoteInput ? 'Close note input' : 'Add note'}
        >
          {showNoteInput ? (
            <X className="h-3 w-3" />
          ) : (
            <PenSquare className="h-3 w-3" />
          )}
        </Button>
      </div>
      <div className="space-y-3 pt-2">
        {showNoteInput && (
          <AddNoteForm
            newNote={newNote}
            setNewNote={setNewNote}
            newFiles={newFiles}
            savingNote={savingNote}
            onFileSelect={(e) => onFileSelect(e, false)}
            onRemoveFile={(index) => onRemoveFile(index, false)}
            onCreateNote={handleCreateNote}
            usersList={usersList}
          />
        )}

        {loadingNotes ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-xs text-muted-foreground">Loading notes...</span>
          </div>
        ) : notes.length === 0 ? (
          <EmptyNotesState />
        ) : (
          <NotesActivityFeed
            notes={notes}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onNoteClick={(note) => onStartEdit(note)}
            onStartEdit={onStartEdit}
            onDeleteNote={onDeleteNote}
            usersList={usersList}
            newlyAddedNoteIds={newlyAddedNoteIds}
            currentUser={currentUser}
          />
        )}
      </div>

      <EditNoteModal
        open={editModalOpen}
        onOpenChange={(open) => {
          setEditModalOpen(open)
          if (!open) {
            onCancelEdit()
          }
        }}
        note={editingNote}
        editingNoteContent={editingNoteContent}
        setEditingNoteContent={setEditingNoteContent}
        editingFiles={editingFiles}
        removedAttachmentIds={removedAttachmentIds}
        savingNote={savingNote}
        onFileSelect={(e) => onFileSelect(e, true)}
        onRemoveFile={(index) => onRemoveFile(index, true)}
        onRemoveExistingAttachment={onRemoveExistingAttachment}
        onUpdateNote={onUpdateNote}
        usersList={usersList}
      />
    </div>
  )
}
