import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Send, Paperclip, X, Loader2, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FilePreview } from '@/hooks/usePropertyNotes'

interface User {
  id: number
  name?: string
  email: string
}

interface AddNoteFormProps {
  newNote: string
  setNewNote: (value: string) => void
  newFiles: FilePreview[]
  savingNote: boolean
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRemoveFile: (index: number) => void
  onCreateNote: () => void
  usersList?: User[]
}

const MAX_NOTE_LENGTH = 2000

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

export function AddNoteForm({
  newNote,
  setNewNote,
  newFiles,
  savingNote,
  onFileSelect,
  onRemoveFile,
  onCreateNote,
  usersList = []
}: AddNoteFormProps) {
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
      // Check if this node is inside a mention chip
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
        // Only include text nodes that are NOT inside mention chips
        if (!isInsideMention(node)) {
          text += node.textContent
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement
        // If this is a mention chip, add the mention text instead
        if (el.dataset.mention) {
          text += el.dataset.mention + ' '
          return // Don't traverse children of mention chips
        }
      }

      // Traverse children
      for (let i = 0; i < node.childNodes.length; i++) {
        traverse(node.childNodes[i])
      }
    }

    traverse(element)

    return text.trim()
  }

  // Update newNote when contenteditable changes
  const handleContentChange = () => {
    if (!editableRef.current || isComposing || isUpdatingRef.current) return

    const plainText = extractPlainText(editableRef.current)
    if (plainText !== newNote) {
      setNewNote(plainText)
    }
  }

  // Filter users based on mention query
  const filteredUsers = usersList.filter(user => {
    const query = mentionQuery.toLowerCase()
    const name = (user.name || '').toLowerCase()
    const email = user.email.toLowerCase()
    return name.includes(query) || email.includes(query)
  }).slice(0, 5) // Limit to 5 results

  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (isComposing) return

    // Check character limit before processing
    if (!editableRef.current) return
    const currentText = extractPlainText(editableRef.current)

    // If we're at the limit and trying to add more text, prevent it
    if (currentText.length >= MAX_NOTE_LENGTH) {
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)
        // Only allow deletion or replacement, not addition
        if (range.collapsed) {
          // Cursor is collapsed (no selection), prevent adding new text
          e.preventDefault()
          return
        }
      }
    }

    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    let textNode = range.startContainer

    // Find the text node
    while (textNode && textNode.nodeType !== Node.TEXT_NODE) {
      textNode = textNode.parentNode as Node
    }

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return

    const textContent = textNode.textContent || ''
    const textBeforeCursor = textContent.substring(0, range.startOffset)

    // Check for @ mention
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')

    if (lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1)
      // Check if there's a space or newline after @ (meaning mention is complete)
      if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
        mentionStartRef.current = lastAtIndex
        const query = textAfterAt.toLowerCase()
        setMentionQuery(query)

        // Calculate position for popover
        const editable = editableRef.current
        const container = containerRef.current
        if (!editable || !container) return

        const rangeRect = range.getBoundingClientRect()
        const containerRect = container.getBoundingClientRect()

        const relativeTop = rangeRect.bottom - containerRect.top + 4
        let relativeLeft = rangeRect.left - containerRect.left + 8

        const dropdownWidth = 256
        const viewportWidth = window.innerWidth
        const dropdownRightEdge = rangeRect.left + dropdownWidth

        if (dropdownRightEdge > viewportWidth - 16) {
          relativeLeft = Math.max(8, rangeRect.right - containerRect.left - dropdownWidth - 8)
        }

        relativeLeft = Math.max(8, relativeLeft)

        setMentionPosition({
          top: relativeTop,
          left: relativeLeft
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

    // Find the text node
    while (textNode && textNode.nodeType !== Node.TEXT_NODE) {
      textNode = textNode.parentNode as Node
    }

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return

    const textContent = textNode.textContent || ''
    const textBeforeCursor = textContent.substring(0, range.startOffset)
    const textAfterCursor = textContent.substring(range.startOffset)
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')

    if (lastAtIndex !== -1) {
      const textBeforeAt = textContent.substring(0, lastAtIndex)

      // Create mention chip
      const chip = document.createElement('span')
      chip.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium mr-1'
      chip.contentEditable = 'false'
      chip.dataset.mention = `@${user.email}`

      const avatar = document.createElement('span')
      avatar.className = 'inline-flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-medium flex-shrink-0'
      avatar.textContent = getInitials(user.name, user.email)

      const name = document.createElement('span')
      name.textContent = user.name || user.email

      const removeBtn = document.createElement('button')
      removeBtn.type = 'button'
      removeBtn.className = 'ml-0.5 hover:bg-primary/20 rounded-full p-0.5 transition-colors'
      removeBtn.style.cssText = 'display: inline-flex; align-items: center; justify-content: center;'
      removeBtn.dataset.removeMention = `@${user.email}`
      removeBtn.innerHTML = '<svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>'
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        e.preventDefault()
        handleRemoveMention(e as any, `@${user.email}`)
      })

      chip.appendChild(avatar)
      chip.appendChild(name)
      chip.appendChild(removeBtn)

      // Create space after mention
      const space = document.createTextNode(' ')

      // Replace the @query text with chip
      if (textNode.parentNode) {
        const beforeNode = document.createTextNode(textBeforeAt)
        const afterNode = document.createTextNode(textAfterCursor)

        textNode.parentNode.insertBefore(beforeNode, textNode)
        textNode.parentNode.insertBefore(chip, textNode)
        textNode.parentNode.insertBefore(space, textNode)
        textNode.parentNode.insertBefore(afterNode, textNode)
        textNode.parentNode.removeChild(textNode)

        // Set cursor after the space
        const newRange = document.createRange()
        newRange.setStartAfter(space)
        newRange.collapse(true)
        selection.removeAllRanges()
        selection.addRange(newRange)
      }
    }

    setShowMentionPopover(false)
    mentionStartRef.current = -1
    handleContentChange()

    // Focus the editable div
    setTimeout(() => {
      editableRef.current?.focus()
    }, 0)
  }

  const handleRemoveMention = (e: React.MouseEvent, mentionText: string) => {
    e.stopPropagation()
    e.preventDefault()

    if (!editableRef.current) return

    // Find and remove the mention chip
    const chips = editableRef.current.querySelectorAll(`[data-mention="${mentionText}"]`)
    chips.forEach(chip => {
      const parent = chip.parentNode
      if (parent) {
        // Remove the chip and any trailing space
        const nextSibling = chip.nextSibling
        if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent === ' ') {
          parent.removeChild(nextSibling)
        }
        parent.removeChild(chip)

        // Normalize text nodes
        parent.normalize()
      }
    })

    handleContentChange()

    // Refocus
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
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        handleMentionSelect(filteredUsers[selectedMentionIndex])
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setShowMentionPopover(false)
        mentionStartRef.current = -1
      }
    } else if (e.key === 'Backspace' && editableRef.current) {
      // Handle backspace on mention chips
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)
        const node = range.startContainer

        if (range.startOffset === 0 && node.previousSibling) {
          const prevNode = node.previousSibling as HTMLElement
          if (prevNode.dataset?.mention) {
            e.preventDefault()
            handleRemoveMention(e as any, prevNode.dataset.mention)
          }
        }
      }
    }
  }

  // Render content with mentions as chips
  const renderContent = () => {
    if (!editableRef.current || isUpdatingRef.current) return

    // Only render if content is empty or doesn't match current state
    const currentText = extractPlainText(editableRef.current)
    if (currentText === newNote && editableRef.current.innerHTML) return

    isUpdatingRef.current = true

    // Parse newNote and create HTML with chips
    const parts: Array<{ type: 'text' | 'mention'; content: string; user?: User }> = []
    let lastIndex = 0
    const mentionPattern = /@([\w\.-]+(?:@[\w\.-]+)?)/g
    let match

    while ((match = mentionPattern.exec(newNote)) !== null) {
      // Add text before mention
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: newNote.substring(lastIndex, match.index) })
      }

      // Find user for mention
      const mentionEmail = match[1]
      const user = usersList.find(u => u.email === mentionEmail || u.email.split('@')[0] === mentionEmail)

      if (user) {
        parts.push({ type: 'mention', content: match[0], user })
      } else {
        parts.push({ type: 'text', content: match[0] })
      }

      lastIndex = match.index + match[0].length
    }

    // Add remaining text
    if (lastIndex < newNote.length) {
      parts.push({ type: 'text', content: newNote.substring(lastIndex) })
    }

    // Build HTML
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

    // Preserve cursor position
    const selection = window.getSelection()
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null
    const cursorOffset = range ? range.startOffset : 0
    const cursorNode = range ? range.startContainer : null

    editableRef.current.innerHTML = html || '<br>'

    // Restore cursor
    if (range && editableRef.current.firstChild) {
      try {
        const newRange = document.createRange()
        const walker = document.createTreeWalker(
          editableRef.current,
          NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
          null
        )

        let node
        let offset = 0
        while (node = walker.nextNode()) {
          if (node.nodeType === Node.TEXT_NODE) {
            const textLength = node.textContent?.length || 0
            if (offset + textLength >= cursorOffset) {
              newRange.setStart(node, cursorOffset - offset)
              newRange.collapse(true)
              selection?.removeAllRanges()
              selection?.addRange(newRange)
              break
            }
            offset += textLength
          }
        }
      } catch (e) {
        // Ignore cursor restoration errors
      }
    }

    setTimeout(() => {
      isUpdatingRef.current = false
    }, 0)
  }

  // Sync content when newNote changes externally
  useEffect(() => {
    if (editableRef.current && !isComposing && !isUpdatingRef.current) {
      const currentText = extractPlainText(editableRef.current)
      if (currentText !== newNote) {
        renderContent()
      }
    }
  }, [newNote, usersList])

  // Add click handlers to mention chip remove buttons
  useEffect(() => {
    if (!editableRef.current) return

    const removeButtons = editableRef.current.querySelectorAll('[data-remove-mention]')
    removeButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation()
        e.preventDefault()
        const mentionText = (button as HTMLElement).dataset.removeMention
        if (mentionText) {
          handleRemoveMention(e as any, mentionText)
        }
      })
    })
  }, [editableRef.current?.innerHTML])

  return (
    <Card className="border-0">
      <CardContent className="p-0">
        <div className="space-y-2">
          <div ref={containerRef} className="relative w-full">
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
                "min-h-[64px] w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                "resize-none pr-24 overflow-y-auto",
                "empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground",
                "[&_span[data-mention]]:cursor-pointer [&_span[data-mention]]:hover:bg-primary/20",
                "[&_span[data-mention]]:transition-colors"
              )}
              style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
            />
            {showMentionPopover && filteredUsers.length > 0 && (
              <div
                className="absolute z-50 w-64 bg-popover border rounded-md shadow-md p-1"
                style={{
                  top: `${mentionPosition.top}px`,
                  left: `${mentionPosition.left}px`,
                }}
              >
                <div className="max-h-48 overflow-y-auto">
                  {filteredUsers.map((user, index) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleMentionSelect(user)}
                      className={cn(
                        "group w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-left hover:bg-accent transition-colors",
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
              </div>
            )}
            <input
              type="file"
              id="new-note-files"
              multiple
              className="hidden"
              onChange={onFileSelect}
            />
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5">
              <span className={cn(
                "text-[10px] text-muted-foreground tabular-nums",
                newNote.length > MAX_NOTE_LENGTH && "text-destructive"
              )}>
                {newNote.length}/{MAX_NOTE_LENGTH}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 hover:bg-muted"
                onClick={() => document.getElementById('new-note-files')?.click()}
                title="Attach files"
              >
                <Paperclip className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                onClick={onCreateNote}
                disabled={(!newNote.trim() && newFiles.length === 0) || savingNote || newNote.length > MAX_NOTE_LENGTH}
                size="sm"
                className="h-6 px-2 text-xs"
              >
                {savingNote ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
          {newFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {newFiles.map((fp, index) => (
                <div key={index} className="relative inline-block">
                  {fp.preview ? (
                    <>
                      <img
                        src={fp.preview}
                        alt={fp.file.name}
                        className="max-h-32 rounded border"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute top-1 right-1 h-5 w-5 p-0 bg-black/50 hover:bg-black/70 text-white"
                        onClick={() => onRemoveFile(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2 py-1.5 rounded border bg-muted/50 text-xs">
                      <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="truncate max-w-[120px]">{fp.file.name}</span>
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
      </CardContent>
    </Card>
  )
}
