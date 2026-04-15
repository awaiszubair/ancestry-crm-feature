import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, MoreVertical, Edit, Trash2, Pencil, FileText } from 'lucide-react'
import { formatTimeAgo } from '@/utils/communicationsUtils'
import { getUserColor } from '@/utils/userColors'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Note, NoteAttachment } from '@/types/propertyDetail'

interface User {
  id: number
  name?: string
  email: string
}

interface NotesActivityFeedProps {
  notes: Note[]
  searchQuery: string
  onSearchChange: (query: string) => void
  onNoteClick?: (note: Note) => void
  onStartEdit?: (note: Note) => void
  onDeleteNote?: (noteId: number) => void
  usersList?: User[]
  newlyAddedNoteIds?: Set<number>
  currentUser?: { email?: string; id?: number } | null
}

function isImageType(type: string): boolean {
  return type.startsWith('image/')
}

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

export function NotesActivityFeed({ notes, searchQuery, onSearchChange, onNoteClick, onStartEdit, onDeleteNote, usersList = [], newlyAddedNoteIds = new Set(), currentUser }: NotesActivityFeedProps) {
  const filteredNotes = notes.filter((note) => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    const contentMatch = note.content?.toLowerCase().includes(query)
    const authorMatch =
      note.created_by_name?.toLowerCase().includes(query) ||
      note.created_by_email?.toLowerCase().includes(query)
    return contentMatch || authorMatch
  })

  // Parse mentions and render as chips
  const parseNoteContent = (content: string) => {
    if (!content || usersList.length === 0) {
      return [{ type: 'text' as const, content }]
    }

    const parts: Array<{ type: 'text' | 'mention'; content: string; user?: User }> = []
    let lastIndex = 0
    const mentionPattern = /@([\w\.-]+(?:@[\w\.-]+)?)/g
    let match

    while ((match = mentionPattern.exec(content)) !== null) {
      // Add text before mention
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: content.substring(lastIndex, match.index) })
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
    if (lastIndex < content.length) {
      parts.push({ type: 'text', content: content.substring(lastIndex) })
    }

    return parts
  }

  // Get the first displayable attachment for a note (thumbnail in feed)
  const getFirstAttachment = (note: Note): NoteAttachment | null => {
    const attachments = note.attachments || []
    if (attachments.length > 0) return attachments[0]
    return null
  }

  return (
    <div className="flex flex-col max-h-[500px] min-h-0">
      {/* Sticky Search Input */}
      <div className="sticky top-0 z-10 bg-background border-b pb-1.5 mb-1.5 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8 h-7 text-xs"
          />
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto min-h-0 px-1">
        <div className="space-y-1">
          {filteredNotes.length === 0 ? (
            <div className="text-xs text-muted-foreground text-center py-8">
              {searchQuery ? 'No notes match your search' : 'No notes yet'}
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isNew = newlyAddedNoteIds.has(note.id)
              const firstAttachment = getFirstAttachment(note)
              const hasLegacyImage = !firstAttachment && !!note.image_url
              return (
              <div
                key={note.id}
                id={`note-${note.id}`}
                onClick={(e) => {
                  if (!note.can_edit) return
                  // Don't trigger onNoteClick if clicking on dropdown menu
                  if ((e.target as HTMLElement).closest('[role="menu"]') || (e.target as HTMLElement).closest('button')) {
                    return
                  }
                  onNoteClick?.(note)
                }}
                className={`flex items-start gap-2 py-1.5 px-2 rounded hover:bg-accent/50 transition-colors group ${onNoteClick && note.can_edit ? 'cursor-pointer' : ''} ${isNew ? 'animate-note-highlight' : ''}`}
                style={isNew ? {
                  animation: 'noteHighlight 1.5s ease-out',
                } : undefined}
              >
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Avatar className="h-7 w-7 flex-shrink-0 cursor-pointer">
                        <AvatarFallback
                          className={cn(
                            "text-[10px]",
                            getUserColor(note.created_by_email || note.created_by_name).bg,
                            getUserColor(note.created_by_email || note.created_by_name).text
                          )}
                        >
                          {getInitials(note.created_by_name, note.created_by_email)}
                        </AvatarFallback>
                      </Avatar>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{note.created_by_name || note.created_by_email || 'Unknown'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <div className="text-xs text-foreground flex-1 min-w-0 break-words">
                      {parseNoteContent(note.content).map((part, index) => {
                        if (part.type === 'mention' && part.user) {
                          return (
                            <span
                              key={index}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-medium mr-1"
                            >
                              <span className="inline-flex items-center justify-center h-3 w-3 rounded-full bg-primary text-primary-foreground text-[8px] font-medium flex-shrink-0">
                                {getInitials(part.user.name, part.user.email)}
                              </span>
                              <span>{part.user.name || part.user.email}</span>
                            </span>
                          )
                        }
                        return <span key={index}>{part.content}</span>
                      })}
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {formatTimeAgo(note.created_at)}
                        {(() => {
                          // Check if note was actually edited (not just created)
                          const created = new Date(note.created_at)
                          const updated = new Date(note.updated_at)
                          const diffSeconds = Math.abs((updated.getTime() - created.getTime()) / 1000)
                          // Only show "edited" if the difference is more than 2 seconds
                          return diffSeconds > 2 && (
                            <span className="inline-flex items-center gap-0.5 text-muted-foreground ml-1" title="This note was edited">
                              <Pencil className="h-3 w-3" />
                            </span>
                          )
                        })()}
                      </span>
                      {(() => {
                        // Check if current user created this note
                        const isCurrentUserNote = currentUser && (
                          (note.created_by_email && note.created_by_email === currentUser.email) ||
                          (currentUser.id && (note as any).created_by === currentUser.id)
                        )
                        // Only show menu if user can edit/delete AND it's their note
                        return (note.can_edit || note.can_delete) && isCurrentUserNote
                      })() && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
                            {note.can_edit && (
                              <DropdownMenuItem
                                onSelect={() => {
                                  onStartEdit?.(note)
                                }}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                            )}
                            {note.can_delete && (
                              <>
                                {note.can_edit && <DropdownMenuSeparator />}
                                <DropdownMenuItem
                                  onSelect={() => {
                                    onDeleteNote?.(note.id)
                                  }}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                  {/* Show first attachment as thumbnail */}
                  {firstAttachment && (
                    isImageType(firstAttachment.file_type) ? (
                      <img
                        src={firstAttachment.file_url}
                        alt={firstAttachment.file_name}
                        className="mt-1 max-w-[200px] max-h-[100px] object-cover rounded border"
                      />
                    ) : (
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <FileText className="h-3 w-3" />
                        <span className="truncate max-w-[150px]">{firstAttachment.file_name}</span>
                      </div>
                    )
                  )}
                  {/* Legacy image fallback */}
                  {hasLegacyImage && (
                    <img
                      src={note.image_url}
                      alt="Note attachment"
                      className="mt-1 max-w-[200px] max-h-[100px] object-cover rounded border"
                    />
                  )}
                  {/* Show attachment count if more than one */}
                  {(note.attachments || []).length > 1 && (
                    <span className="text-[10px] text-muted-foreground mt-0.5 block">
                      +{(note.attachments || []).length - 1} more attachment{(note.attachments || []).length - 1 > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
