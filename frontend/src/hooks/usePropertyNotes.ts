import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import type { Note } from '../types/propertyDetail'
import { useWebSocket } from './useWebSocket'

export interface FilePreview {
  file: File
  preview: string | null  // base64 data URL for images, null for non-images
}

interface UsePropertyNotesParams {
  propertyId: string | undefined
  onUpdate?: () => void
  currentUser?: { email?: string; id?: number } | null
  errorDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
  }
  deleteConfirmDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      cancelText?: string
      variant: string
      onConfirm: () => void
    }) => void
  }
}

function isImageType(type: string): boolean {
  return type.startsWith('image/')
}

function createFilePreview(file: File): Promise<FilePreview> {
  return new Promise((resolve) => {
    if (isImageType(file.type)) {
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

export function usePropertyNotes(params: UsePropertyNotesParams) {
  const { propertyId, onUpdate, currentUser, errorDialog, deleteConfirmDialog } = params

  const [notes, setNotes] = useState<Note[]>([])
  const [loadingNotes, setLoadingNotes] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [newFiles, setNewFiles] = useState<FilePreview[]>([])
  const [editingNoteId] = useState<number | null>(null)
  const [editingNoteContent, setEditingNoteContent] = useState('')
  const [editingFiles, setEditingFiles] = useState<FilePreview[]>([])
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState<number[]>([])
  const [savingNote, setSavingNote] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)

  // Track the last note we created to avoid duplicates from WebSocket
  const lastCreatedNoteIdRef = useRef<number | null>(null)

  // Track newly added notes for highlight animation
  const [newlyAddedNoteIds, setNewlyAddedNoteIds] = useState<Set<number>>(new Set())

  const fetchNotes = async () => {
    if (!propertyId) return

    try {
      setLoadingNotes(true)
      const response = await axios.get(`${API_URL}/property-details/properties/${propertyId}/notes/`, {
        withCredentials: true,
      })
      const notesData = response.data.results || []
      setNotes(notesData)
      onUpdate?.()
    } catch (error) {
      console.error('Error fetching notes:', error)
    } finally {
      setLoadingNotes(false)
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isEditing: boolean = false) => {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return

    const previews = await Promise.all(
      Array.from(fileList).map((file) => createFilePreview(file))
    )

    if (isEditing) {
      setEditingFiles((prev) => [...prev, ...previews])
    } else {
      setNewFiles((prev) => [...prev, ...previews])
    }

    // Reset input so the same file can be re-selected
    e.target.value = ''
  }

  const handleRemoveFile = (index: number, isEditing: boolean = false) => {
    if (isEditing) {
      setEditingFiles((prev) => prev.filter((_, i) => i !== index))
    } else {
      setNewFiles((prev) => prev.filter((_, i) => i !== index))
    }
  }

  const handleRemoveExistingAttachment = (attachmentId: number) => {
    setRemovedAttachmentIds((prev) => [...prev, attachmentId])
  }

  const handleCreateNote = async () => {
    if (!propertyId) return
    if (!newNote.trim() && newFiles.length === 0) return

    try {
      setSavingNote(true)
      const formDataObj = new FormData()
      if (newNote.trim()) {
        formDataObj.append('content', newNote.trim())
      }
      for (const fp of newFiles) {
        formDataObj.append('files', fp.file)
      }

      const response = await axios.post(`${API_URL}/property-details/properties/${propertyId}/notes/`, formDataObj, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      // Track the note we just created to avoid duplicate from WebSocket
      if (response.data?.id) {
        lastCreatedNoteIdRef.current = response.data.id
      }

      setNewNote('')
      setNewFiles([])

      // Don't refetch immediately - WebSocket will update the list
      // But refetch after a short delay to ensure we have the latest data
      setTimeout(() => {
        fetchNotes()
      }, 500)

      onUpdate?.()
    } catch (error: any) {
      console.error('Error creating note:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to create note',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSavingNote(false)
    }
  }

  const handleUpdateNote = async () => {
    if (!propertyId || !editingNote) return

    // Check if there's content, new files, or remaining existing attachments
    const remainingAttachments = (editingNote.attachments || []).filter(
      (a) => !removedAttachmentIds.includes(a.id)
    )
    if (!editingNoteContent.trim() && editingFiles.length === 0 && remainingAttachments.length === 0) {
      return
    }

    try {
      setSavingNote(true)
      const formDataObj = new FormData()
      if (editingNoteContent.trim()) {
        formDataObj.append('content', editingNoteContent.trim())
      }
      for (const fp of editingFiles) {
        formDataObj.append('files', fp.file)
      }
      for (const id of removedAttachmentIds) {
        formDataObj.append('remove_attachments', String(id))
      }

      await axios.put(`${API_URL}/property-details/properties/${propertyId}/notes/${editingNote.id}/`, formDataObj, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      setEditModalOpen(false)
      setEditingNote(null)
      setEditingNoteContent('')
      setEditingFiles([])
      setRemovedAttachmentIds([])
      await fetchNotes()
      onUpdate?.()
    } catch (error: any) {
      console.error('Error updating note:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to update note',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setSavingNote(false)
    }
  }

  const handleDeleteNote = (noteId: number) => {
    // Make sure edit modal is closed before opening delete confirmation
    if (editModalOpen) {
      setEditModalOpen(false)
      setEditingNote(null)
      setEditingNoteContent('')
      setEditingFiles([])
      setRemovedAttachmentIds([])
    }

    deleteConfirmDialog.openDialog({
      title: 'Delete Note',
      description: 'Are you sure you want to delete this note? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        if (!propertyId) return
        try {
          await axios.delete(`${API_URL}/property-details/properties/${propertyId}/notes/${noteId}/`, {
            withCredentials: true,
          })
          await fetchNotes()
          onUpdate?.()
        } catch (error: any) {
          console.error('Error deleting note:', error)
          errorDialog.openDialog({
            title: 'Error',
            description: error.response?.data?.error || 'Failed to delete note',
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        }
      }
    })
  }

  const startEditingNote = (note: Note) => {
    setEditingNote(note)
    setEditingNoteContent(note.content || '')
    setEditingFiles([])
    setRemovedAttachmentIds([])
    setEditModalOpen(true)
  }

  const cancelEditingNote = () => {
    setEditModalOpen(false)
    setEditingNote(null)
    setEditingNoteContent('')
    setEditingFiles([])
    setRemovedAttachmentIds([])
  }

  // WebSocket connection for real-time note updates
  useWebSocket({
    url: propertyId ? `/ws/properties/${propertyId}/notes/` : '',
    enabled: !!propertyId,
    onOpen: () => {
      console.log(`[Notes WebSocket] Connected for property ${propertyId}`)
    },
    onMessage: (message) => {
      console.log(`[Notes WebSocket] Received message:`, message)
      if (message.type === 'note_created' && message.note) {
        const newNote: Note = message.note
        console.log(`[Notes WebSocket] Note created:`, newNote)

        // Skip if this is the note we just created (avoid duplicate)
        if (lastCreatedNoteIdRef.current === newNote.id) {
          console.log(`[Notes WebSocket] Skipping duplicate note ${newNote.id} (we created it)`)
          lastCreatedNoteIdRef.current = null
          return
        }

        // Add new note to the beginning of the list
        setNotes((prevNotes) => {
          // Check if note already exists (avoid duplicates)
          if (prevNotes.some(n => n.id === newNote.id)) {
            console.log(`[Notes WebSocket] Note ${newNote.id} already exists, skipping`)
            return prevNotes
          }
          console.log(`[Notes WebSocket] Adding note ${newNote.id} to list`)

          // Only mark as newly added for highlight animation if it's NOT from the current user
          const isCurrentUserNote = currentUser && (
            (newNote.created_by_email && newNote.created_by_email === currentUser.email) ||
            (currentUser.id && (newNote as any).created_by === currentUser.id)
          )

          if (!isCurrentUserNote) {
            // Mark as newly added for highlight animation
            setNewlyAddedNoteIds((prev) => new Set([...prev, newNote.id]))

            // Remove highlight after animation completes (1.5 seconds)
            setTimeout(() => {
              setNewlyAddedNoteIds((prev) => {
                const next = new Set(prev)
                next.delete(newNote.id)
                return next
              })
            }, 1500)
          }

          return [newNote, ...prevNotes]
        })
        onUpdate?.()
      } else if (message.type === 'note_updated' && message.note) {
        const updatedNote: Note = message.note
        console.log(`[Notes WebSocket] Note updated:`, updatedNote)

        // Update the note in the list
        setNotes((prevNotes) =>
          prevNotes.map((note) =>
            note.id === updatedNote.id ? updatedNote : note
          )
        )
        onUpdate?.()
      } else if (message.type === 'note_deleted' && message.note_id) {
        const deletedNoteId = message.note_id
        console.log(`[Notes WebSocket] Note deleted:`, deletedNoteId)

        // Remove the note from the list
        setNotes((prevNotes) =>
          prevNotes.filter((note) => note.id !== deletedNoteId)
        )
        onUpdate?.()
      }
    },
    onError: (error) => {
      console.error('[Notes WebSocket] Error:', error)
    },
    onClose: () => {
      console.log(`[Notes WebSocket] Disconnected for property ${propertyId}`)
    },
  })

  useEffect(() => {
    if (propertyId) {
      fetchNotes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  return {
    notes,
    loadingNotes,
    newNote,
    setNewNote,
    newFiles,
    editingNoteId,
    editingNoteContent,
    setEditingNoteContent,
    editingFiles,
    removedAttachmentIds,
    savingNote,
    handleFileSelect,
    handleRemoveFile,
    handleRemoveExistingAttachment,
    handleCreateNote,
    handleUpdateNote,
    handleDeleteNote,
    startEditingNote,
    cancelEditingNote,
    refetchNotes: fetchNotes,
    newlyAddedNoteIds,
    editingNote,
    editModalOpen,
    setEditModalOpen,
  }
}
