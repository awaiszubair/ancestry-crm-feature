import React, { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Send, Paperclip, X, Loader2, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { NoteAttachment } from '@/types/propertyDetail'
import type { FilePreview } from '@/hooks/usePropertyNotes'

interface User {
  id: number
  name?: string
  email: string
}

interface Note {
  id: number
  content: string
  image_url?: string
  attachments?: NoteAttachment[]
  created_by_name?: string
  created_by_email?: string
}

interface EditNoteModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  note: Note | null
  editingNoteContent: string
  setEditingNoteContent: (value: string) => void
  editingFiles: FilePreview[]
  removedAttachmentIds: number[]
  savingNote: boolean
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRemoveFile: (index: number) => void
  onRemoveExistingAttachment: (attachmentId: number) => void
  onUpdateNote: () => void
  usersList?: User[]
}

const MAX_NOTE_LENGTH = 2000

function isImageType(type: string): boolean {
  return type.startsWith('image/')
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Helper to get user initials
const getInitials = (name?: string, email?: string): string => {
  if (name) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return parts[0][0].toUpperCase()
  }
  if (email) {
    return email[0].toUpperCase()
  }
  return '?'
}

export function EditNoteModal({
  open,
  onOpenChange,
  note,
  editingNoteContent,
  setEditingNoteContent,
  editingFiles,
  removedAttachmentIds,
  savingNote,
  onFileSelect,
  onRemoveFile,
  onRemoveExistingAttachment,
  onUpdateNote,
  usersList = []
}: EditNoteModalProps) {
  const [mentionQuery, setMentionQuery] = useState('')
  const [showMentionPopover, setShowMentionPopover] = useState(false)
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 })
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0)
  const editableRef = useRef<HTMLDivElement>(null)
  const mentionStartRef = useRef<number>(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isComposing, setIsComposing] = useState(false)
  const isUpdatingRef = useRef(false)

  // Extract plain text from contenteditable (for backend submission)
  const extractPlainText = (element: HTMLElement): string => {
    let text = ''

    const traverse = (node: Node) => {
      const isInsideMention = (n: Node): boolean => {
        let parent = n.parentNode
        while (parent && parent !== element) {
          if (parent.nodeType === Node.ELEMENT_NODE) {
            const el = parent as HTMLElement
            if (el.dataset?.mention) {
              return true
            }
          }
          parent = parent.parentNode
        }
        return false
      }

      if (node.nodeType === Node.TEXT_NODE) {
        if (!isInsideMention(node)) {
          text += node.textContent
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement
        if (el.dataset.mention) {
          text += el.dataset.mention + ' '
          return
        }
      }

      for (let i = 0; i < node.childNodes.length; i++) {
        traverse(node.childNodes[i])
      }
    }

    traverse(element)
    return text.trim()
  }

  const handleContentChange = () => {
    if (!editableRef.current || isComposing || isUpdatingRef.current) return

    const plainText = extractPlainText(editableRef.current)
    if (plainText !== editingNoteContent) {
      setEditingNoteContent(plainText)
    }
  }

  const filteredUsers = usersList.filter(user => {
    const query = mentionQuery.toLowerCase()
    const name = (user.name || '').toLowerCase()
    const email = user.email.toLowerCase()
    return name.includes(query) || email.includes(query)
  }).slice(0, 5)

  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (isComposing) return

    if (!editableRef.current) return
    const currentText = extractPlainText(editableRef.current)

    if (currentText.length >= MAX_NOTE_LENGTH) {
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)
        if (range.collapsed) {
          e.preventDefault()
          return
        }
      }
    }

    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    let textNode = range.startContainer

    while (textNode && textNode.nodeType !== Node.TEXT_NODE) {
      textNode = textNode.parentNode as Node
    }

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return

    const textContent = textNode.textContent || ''
    const textBeforeCursor = textContent.substring(0, range.startOffset)

    const lastAtIndex = textBeforeCursor.lastIndexOf('@')

    if (lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1)
      if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
        mentionStartRef.current = lastAtIndex
        const query = textAfterAt.toLowerCase()
        setMentionQuery(query)

        const editable = editableRef.current
        const container = containerRef.current
        if (!editable || !container) return

        const rangeRect = range.getBoundingClientRect()

        // Use viewport coordinates for portal positioning
        let absoluteTop = rangeRect.bottom + 4
        let absoluteLeft = rangeRect.left + 8

        const dropdownWidth = 256
        const viewportWidth = window.innerWidth
        const dropdownRightEdge = rangeRect.left + dropdownWidth

        if (dropdownRightEdge > viewportWidth - 16) {
          absoluteLeft = Math.max(8, rangeRect.right - dropdownWidth - 8)
        }

        absoluteLeft = Math.max(8, absoluteLeft)

        setMentionPosition({
          top: absoluteTop,
          left: absoluteLeft
        })

        setShowMentionPopover(true)
        setSelectedMentionIndex(0)
        handleContentChange()
        return
      }
    }

    setShowMentionPopover(false)
    mentionStartRef.current = -1
    handleContentChange()
  }

  const handleMentionSelect = (user: User) => {
    if (mentionStartRef.current === -1 || !editableRef.current) return

    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    let textNode = range.startContainer

    while (textNode && textNode.nodeType !== Node.TEXT_NODE) {
      textNode = textNode.parentNode as Node
    }

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return

    const textContent = textNode.textContent || ''
    const textBeforeAt = textContent.substring(0, mentionStartRef.current)
    const textAfterCursor = textContent.substring(range.startOffset)

    const mentionText = `@${user.email}`

    if (editableRef.current) {
      const chip = document.createElement('span')
      chip.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium mr-1'
      chip.contentEditable = 'false'
      chip.setAttribute('data-mention', mentionText)

      const initialsSpan = document.createElement('span')
      initialsSpan.className = 'inline-flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-medium flex-shrink-0'
      initialsSpan.textContent = getInitials(user.name, user.email)

      const nameSpan = document.createElement('span')
      nameSpan.textContent = user.name || user.email

      chip.appendChild(initialsSpan)
      chip.appendChild(nameSpan)

      const space = document.createTextNode(' ')
      const afterNode = document.createTextNode(textAfterCursor)

      textNode.textContent = textBeforeAt
      textNode.parentNode?.insertBefore(chip, textNode.nextSibling)
      textNode.parentNode?.insertBefore(space, chip.nextSibling)
      textNode.parentNode?.insertBefore(afterNode, space.nextSibling)

      const newRange = document.createRange()
      newRange.setStartAfter(space)
      newRange.collapse(true)
      selection.removeAllRanges()
      selection.addRange(newRange)
    }

    setShowMentionPopover(false)
    mentionStartRef.current = -1
    handleContentChange()

    setTimeout(() => {
      editableRef.current?.focus()
    }, 0)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (showMentionPopover && filteredUsers.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedMentionIndex(prev =>
          prev < filteredUsers.length - 1 ? prev + 1 : prev
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedMentionIndex(prev => prev > 0 ? prev - 1 : 0)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        handleMentionSelect(filteredUsers[selectedMentionIndex])
      } else if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault()
        if (filteredUsers[selectedMentionIndex]) {
          handleMentionSelect(filteredUsers[selectedMentionIndex])
        }
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setShowMentionPopover(false)
        mentionStartRef.current = -1
      }
    }
  }

  // Render content with mentions as chips
  const renderContent = useCallback(() => {
    if (!editableRef.current || isUpdatingRef.current) return

    const currentText = extractPlainText(editableRef.current)
    if (currentText === editingNoteContent && editableRef.current.innerHTML) return

    isUpdatingRef.current = true

    const parts: Array<{ type: 'text' | 'mention'; content: string; user?: User }> = []
    let lastIndex = 0
    const mentionPattern = /@([\w\.-]+(?:@[\w\.-]+)?)/g
    let match

    while ((match = mentionPattern.exec(editingNoteContent)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: editingNoteContent.substring(lastIndex, match.index) })
      }

      const mentionEmail = match[1]
      const user = usersList.find(u => u.email === mentionEmail || u.email.split('@')[0] === mentionEmail)

      if (user) {
        parts.push({ type: 'mention', content: match[0], user })
      } else {
        parts.push({ type: 'text', content: match[0] })
      }

      lastIndex = match.index + match[0].length
    }

    if (lastIndex < editingNoteContent.length) {
      parts.push({ type: 'text', content: editingNoteContent.substring(lastIndex) })
    }

    let html = ''
    parts.forEach(part => {
      if (part.type === 'mention' && part.user) {
        const initials = getInitials(part.user.name, part.user.email)
        const displayName = part.user.name || part.user.email
        html += `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium mr-1" contenteditable="false" data-mention="${part.content}"><span class="inline-flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-medium flex-shrink-0">${initials}</span><span>${displayName}</span><button type="button" class="ml-0.5 hover:bg-primary/20 rounded-full p-0.5 transition-colors" data-remove-mention="${part.content}" style="display: inline-flex; align-items: center; justify-content: center;"><svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button></span>`
      } else {
        html += part.content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
      }
    })

    editableRef.current.innerHTML = html || '<br>'

    setTimeout(() => {
      isUpdatingRef.current = false
    }, 0)
  }, [editingNoteContent, usersList])

  // Initialize content when modal opens
  useEffect(() => {
    if (open && editableRef.current && note && editingNoteContent) {
      // Force re-render content when modal opens
      isUpdatingRef.current = false // Reset flag
      renderContent()
      setTimeout(() => {
        editableRef.current?.focus()
        const range = document.createRange()
        const selection = window.getSelection()
        if (editableRef.current && selection) {
          range.selectNodeContents(editableRef.current)
          range.collapse(false)
          selection.removeAllRanges()
          selection.addRange(range)
        }
      }, 100)
    }
  }, [open, note?.id, editingNoteContent, renderContent])

  // Sync content when editingNoteContent changes
  useEffect(() => {
    if (editableRef.current && !isComposing && !isUpdatingRef.current && open) {
      const currentText = extractPlainText(editableRef.current)
      if (currentText !== editingNoteContent) {
        renderContent()
      }
    }
  }, [editingNoteContent, usersList, open])

  // Add click handlers to mention chip remove buttons
  useEffect(() => {
    if (!editableRef.current || !open) return

    const removeButtons = editableRef.current.querySelectorAll('[data-remove-mention]')
    removeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation()
        e.preventDefault()
        const mentionText = (button as HTMLElement).dataset.removeMention
        if (mentionText && editableRef.current) {
          const chips = editableRef.current.querySelectorAll(`[data-mention="${mentionText}"]`)
          chips.forEach(chip => {
            const parent = chip.parentNode
            if (parent) {
              const nextSibling = chip.nextSibling
              if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent === ' ') {
                parent.removeChild(nextSibling)
              }
              parent.removeChild(chip)
              parent.normalize()
            }
          })
          handleContentChange()
          setTimeout(() => {
            editableRef.current?.focus()
          }, 0)
        }
      })
    })
  }, [editableRef.current?.innerHTML, open])

  if (!note) return null

  // Existing attachments that haven't been removed
  const existingAttachments = (note.attachments || []).filter(
    (a) => !removedAttachmentIds.includes(a.id)
  )

  // Check if the save button should be disabled
  const hasContent = editingNoteContent.trim().length > 0
  const hasExistingAttachments = existingAttachments.length > 0
  const hasNewFiles = editingFiles.length > 0
  const saveDisabled = (!hasContent && !hasExistingAttachments && !hasNewFiles) || savingNote || editingNoteContent.length > MAX_NOTE_LENGTH

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      onOpenChange(false)
    } else {
      onOpenChange(true)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Note</DialogTitle>
        </DialogHeader>
        <div className="space-y-4" style={{ position: 'relative', zIndex: 1 }}>
          <div ref={containerRef} className="relative w-full" onClick={(e) => e.stopPropagation()}>
            <div
              ref={editableRef}
              contentEditable
              onInput={handleInput}
              onKeyDown={handleKeyDown}
              onPaste={(e) => {
                e.preventDefault()
                const paste = e.clipboardData.getData('text/plain')
                if (!editableRef.current) return

                const currentText = extractPlainText(editableRef.current)
                const selection = window.getSelection()
                if (!selection || selection.rangeCount === 0) return

                const range = selection.getRangeAt(0)
                const remainingChars = MAX_NOTE_LENGTH - currentText.length

                if (remainingChars <= 0) return

                const textToPaste = paste.substring(0, remainingChars)
                const textNode = document.createTextNode(textToPaste)
                range.deleteContents()
                range.insertNode(textNode)
                range.setStartAfter(textNode)
                range.collapse(true)
                selection.removeAllRanges()
                selection.addRange(range)

                handleContentChange()
              }}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => {
                setIsComposing(false)
                handleContentChange()
              }}
              data-placeholder="Write a note... (use @ to mention users)"
              className={cn(
                "min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                "resize-none pr-24 overflow-y-auto",
                "empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground",
                "[&_span[data-mention]]:cursor-pointer [&_span[data-mention]]:hover:bg-primary/20",
                "[&_span[data-mention]]:transition-colors"
              )}
              style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
            />
            {showMentionPopover && filteredUsers.length > 0 && typeof document !== 'undefined' && createPortal(
              <div
                data-mention-dropdown="true"
                className="fixed w-64 bg-popover border rounded-md shadow-md p-1"
                style={{
                  top: `${mentionPosition.top}px`,
                  left: `${mentionPosition.left}px`,
                  pointerEvents: 'auto',
                  zIndex: 9999,
                  position: 'fixed',
                }}
                onMouseDown={(e) => {
                  e.stopPropagation()
                }}
                onClick={(e) => {
                  e.stopPropagation()
                }}
                onPointerDown={(e) => {
                  e.stopPropagation()
                }}
              >
                <div className="max-h-48 overflow-y-auto">
                  {filteredUsers.map((user, index) => (
                    <button
                      key={user.id}
                      type="button"
                      tabIndex={index === selectedMentionIndex ? 0 : -1}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleMentionSelect(user)
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleMentionSelect(user)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.stopPropagation()
                          handleMentionSelect(user)
                        } else if (e.key === 'Tab' && !e.shiftKey) {
                          e.preventDefault()
                          handleMentionSelect(user)
                        }
                      }}
                      className={cn(
                        "group w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-left hover:bg-accent transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                        index === selectedMentionIndex && "bg-accent"
                      )}
                    >
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {getInitials(user.name, user.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {user.name || user.email}
                        </p>
                        {user.name && (
                          <p className="text-xs text-foreground truncate">
                            {user.email}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>,
              document.body
            )}
            <input
              type="file"
              id="edit-note-files-modal"
              multiple
              className="hidden"
              onChange={onFileSelect}
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-2">
              <span className={cn(
                "text-xs text-muted-foreground",
                editingNoteContent.length > MAX_NOTE_LENGTH && "text-destructive"
              )}>
                {editingNoteContent.length}/{MAX_NOTE_LENGTH}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 hover:bg-muted"
                onClick={() => document.getElementById('edit-note-files-modal')?.click()}
                title="Attach files"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                onClick={onUpdateNote}
                disabled={saveDisabled}
                size="sm"
                className="h-8 px-3"
              >
                {savingNote ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Existing attachments */}
          {existingAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {existingAttachments.map((attachment) => (
                <div key={attachment.id} className="relative inline-block">
                  {isImageType(attachment.file_type) ? (
                    <>
                      <img
                        src={attachment.file_url}
                        alt={attachment.file_name}
                        className="max-h-48 rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2 h-6 w-6 p-0 bg-black/50 hover:bg-black/70 text-white"
                        onClick={() => onRemoveExistingAttachment(attachment.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2 py-1.5 rounded border bg-muted/50 text-xs">
                      <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <a
                        href={attachment.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate max-w-[150px] hover:underline text-primary"
                      >
                        {attachment.file_name}
                      </a>
                      <span className="text-muted-foreground flex-shrink-0">{formatFileSize(attachment.file_size)}</span>
                      <button
                        type="button"
                        className="ml-0.5 h-4 w-4 inline-flex items-center justify-center rounded-full hover:bg-muted-foreground/20 text-muted-foreground flex-shrink-0"
                        onClick={() => onRemoveExistingAttachment(attachment.id)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* New files to add */}
          {editingFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {editingFiles.map((fp, index) => (
                <div key={index} className="relative inline-block">
                  {fp.preview ? (
                    <>
                      <img
                        src={fp.preview}
                        alt={fp.file.name}
                        className="max-h-48 rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2 h-6 w-6 p-0 bg-black/50 hover:bg-black/70 text-white"
                        onClick={() => onRemoveFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2 py-1.5 rounded border bg-muted/50 text-xs">
                      <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="truncate max-w-[150px]">{fp.file.name}</span>
                      <span className="text-muted-foreground flex-shrink-0">{formatFileSize(fp.file.size)}</span>
                      <button
                        type="button"
                        className="ml-0.5 h-4 w-4 inline-flex items-center justify-center rounded-full hover:bg-muted-foreground/20 text-muted-foreground flex-shrink-0"
                        onClick={() => onRemoveFile(index)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
