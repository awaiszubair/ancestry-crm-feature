import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '@/config'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { PenSquare, X, FileText } from 'lucide-react'
import { AddNoteForm } from '@/components/features/PropertyDetail/NotesTab/AddNoteForm'
import { useConfirmDialog } from '@/hooks/useConfirmDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { formatTimeAgo } from '@/utils/communicationsUtils'
import type { FilePreview } from '@/hooks/usePropertyNotes'
import type { NoteAttachment } from '@/types/propertyDetail'

interface Note {
  id: number
  content: string
  image_url?: string
  attachments?: NoteAttachment[]
  created_by_name?: string
  created_by_email?: string
  created_at: string
  [key: string]: unknown
}

interface PropertyPreviewNotesColumnProps {
  propertyId: number
  notes: Note[]
  onNotesUpdated: () => void
  usersList?: Array<{ id: number; name?: string; email: string }>
  compact?: boolean
}

function isImageType(type: string): boolean {
  return type.startsWith('image/')
}

function getInitials(name?: string, email?: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return parts[0][0].toUpperCase()
  }
  if (email) return email[0].toUpperCase()
  return '?'
}

function createFilePreview(file: File): Promise<FilePreview> {
  return new Promise((resolve) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onloadend = () => {
        resolve({ file, preview: reader.result as string })
      }
      reader.readAsDataURL(file)
    } else {
      resolve({ file, preview: null })
    }
  })
}

export function PropertyPreviewNotesColumn({
  propertyId,
  notes,
  onNotesUpdated,
  usersList = [],
  compact = false
}: PropertyPreviewNotesColumnProps) {
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [newFiles, setNewFiles] = useState<FilePreview[]>([])
  const [savingNote, setSavingNote] = useState(false)
  const errorDialog = useConfirmDialog()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return
    const previews = await Promise.all(
      Array.from(fileList).map((file) => createFilePreview(file))
    )
    setNewFiles((prev) => [...prev, ...previews])
    e.target.value = ''
  }

  const handleRemoveFile = (index: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCreateNote = async () => {
    if (!newNote.trim() && newFiles.length === 0) return
    try {
      setSavingNote(true)
      const formDataObj = new FormData()
      if (newNote.trim()) formDataObj.append('content', newNote.trim())
      for (const fp of newFiles) {
        formDataObj.append('files', fp.file)
      }
      await axios.post(
        `${API_URL}/property-details/properties/${propertyId}/notes/`,
        formDataObj,
        { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } }
      )
      setNewNote('')
      setNewFiles([])
      setShowNoteInput(false)
      onNotesUpdated()
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Failed to create note'
      errorDialog.openDialog({
        title: 'Error',
        description: msg || 'Failed to create note',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSavingNote(false)
    }
  }

  return (
    <div className={compact ? 'border rounded-lg p-3 h-full flex flex-col' : 'border rounded-lg p-3 h-full flex flex-col'}>
      <div className={compact ? 'flex items-center gap-1.5 mb-2' : 'flex items-center gap-2 mb-2'}>
        <h3 className="text-sm font-semibold">Notes</h3>
        <Button variant="ghost" size="icon" className="h-5 w-5" title={showNoteInput ? 'Close' : 'Add note'} onClick={() => setShowNoteInput(!showNoteInput)}>
          {showNoteInput ? <X className="h-3 w-3" /> : <PenSquare className="h-3 w-3" />}
        </Button>
      </div>
      <div className="space-y-2 flex-1 min-h-0 flex flex-col">
        {showNoteInput && (
          <AddNoteForm
            newNote={newNote}
            setNewNote={setNewNote}
            newFiles={newFiles}
            savingNote={savingNote}
            onFileSelect={handleFileSelect}
            onRemoveFile={handleRemoveFile}
            onCreateNote={handleCreateNote}
            usersList={usersList}
          />
        )}
        <div className="space-y-1.5 max-h-[calc(90vh-200px)] overflow-y-auto flex-1">
          {notes.length === 0 ? (
            <p className="text-xs text-muted-foreground">No notes</p>
          ) : (
            notes.map((note) => {
              const attachments = note.attachments || []
              const firstAttachment = attachments.length > 0 ? attachments[0] : null
              const hasLegacyImage = !firstAttachment && !!note.image_url
              return (
              <div
                key={note.id}
                className="flex items-start gap-1.5 py-1.5 px-2 rounded hover:bg-accent/50 text-xs"
              >
                <Avatar className="h-6 w-6 flex-shrink-0">
                  <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">
                    {getInitials(note.created_by_name as string, note.created_by_email as string)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground break-words">{note.content}</p>
                  <span className="text-[10px] text-muted-foreground">{formatTimeAgo(note.created_at)}</span>
                  {firstAttachment && (
                    isImageType(firstAttachment.file_type) ? (
                      <img
                        src={firstAttachment.file_url}
                        alt={firstAttachment.file_name}
                        className="mt-1 max-w-[120px] max-h-[60px] object-cover rounded border"
                      />
                    ) : (
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <FileText className="h-3 w-3" />
                        <span className="truncate max-w-[100px]">{firstAttachment.file_name}</span>
                      </div>
                    )
                  )}
                  {hasLegacyImage && (
                    <img
                      src={note.image_url as string}
                      alt="Note"
                      className="mt-1 max-w-[120px] max-h-[60px] object-cover rounded border"
                    />
                  )}
                </div>
              </div>
              )
            })
          )}
        </div>
      </div>
      <AlertDialog open={errorDialog.isOpen} onOpenChange={errorDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{errorDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>{errorDialog.config.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={errorDialog.closeDialog}>
              {errorDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
