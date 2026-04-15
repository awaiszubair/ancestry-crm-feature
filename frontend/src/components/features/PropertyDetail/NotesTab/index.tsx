import { Loader2 } from 'lucide-react'
import { AddNoteForm } from './AddNoteForm'
import { NoteCard } from './NoteCard'
import { EmptyNotesState } from './EmptyNotesState'
import { EditNoteModal } from './EditNoteModal'
import type { Note } from '@/types/propertyDetail'
import type { FilePreview } from '@/hooks/usePropertyNotes'

interface NotesTabProps {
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

export function NotesTab({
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
}: NotesTabProps) {
  return (
    <>
      <div className="space-y-6">
        <AddNoteForm
          newNote={newNote}
          setNewNote={setNewNote}
          newFiles={newFiles}
          savingNote={savingNote}
          onFileSelect={(e) => onFileSelect(e, false)}
          onRemoveFile={(index) => onRemoveFile(index, false)}
          onCreateNote={onCreateNote}
          usersList={usersList}
        />

        {loadingNotes ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading notes...</span>
          </div>
        ) : notes.length === 0 ? (
          <EmptyNotesState />
        ) : (
          <div className="space-y-4">
            {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onStartEdit={onStartEdit}
              onDeleteNote={onDeleteNote}
              isNew={newlyAddedNoteIds.has(note.id)}
              currentUser={currentUser}
            />
            ))}
          </div>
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
    </>
  )
}
