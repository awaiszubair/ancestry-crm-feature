import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { MoreVertical, Edit, Trash2, Pencil, FileText, Download } from 'lucide-react'
import { formatRelativeTime, getUserInitials } from '@/utils/relativeTime'
import { getUserColor } from '@/utils/userColors'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Note } from '@/types/propertyDetail'

interface NoteCardProps {
  note: Note
  onStartEdit: (note: Note) => void
  onDeleteNote: (noteId: number) => void
  isNew?: boolean
  currentUser?: { email?: string; id?: number } | null
}

function isImageType(type: string): boolean {
  return type.startsWith('image/')
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function NoteCard({
  note,
  onStartEdit,
  onDeleteNote,
  isNew = false,
  currentUser
}: NoteCardProps) {
  // Check if current user created this note
  const isCurrentUserNote = currentUser && (
    (note.created_by_email && note.created_by_email === currentUser.email) ||
    (currentUser.id && (note as any).created_by === currentUser.id)
  )

  // Only show menu if user can edit/delete AND it's their note
  const showMenu = (note.can_edit || note.can_delete) && isCurrentUserNote

  // Determine attachments to display: prefer new attachments array, fall back to legacy image_url
  const attachments = note.attachments || []
  const hasAttachments = attachments.length > 0
  const hasLegacyImage = !hasAttachments && !!note.image_url

  // Parse mentions and render as chips (for display only)
  const renderNoteContent = useMemo(() => {
    if (!note.content) {
      return null
    }

    // Simple display - mentions will show as @email
    return (
      <div className="text-sm whitespace-pre-wrap leading-relaxed text-foreground">
        {note.content}
      </div>
    )
  }, [note.content])

  return (
    <Card
      id={`note-${note.id}`}
      className={cn(
        "transition-all hover:shadow-md hover:border-primary/20",
        isNew && "animate-note-highlight"
      )}
      style={isNew ? {
        animation: 'noteHighlight 1.5s ease-out',
      } : undefined}
    >
      <CardContent className="pt-6">
        <div className="flex gap-3">
          <Avatar className="h-10 w-10 flex-shrink-0">
            <AvatarFallback
              className={cn(
                "text-sm font-medium",
                getUserColor(note.created_by_email || note.created_by_name).bg,
                getUserColor(note.created_by_email || note.created_by_name).text
              )}
            >
              {getUserInitials(note.created_by_name || '', note.created_by_email || '')}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm font-semibold">
                {note.created_by_name || note.created_by_email || 'Unknown User'}
              </p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {formatRelativeTime(note.created_at)}
                {(() => {
                  // Check if note was actually edited (not just created)
                  const created = new Date(note.created_at)
                  const updated = new Date(note.updated_at)
                  const diffSeconds = Math.abs((updated.getTime() - created.getTime()) / 1000)
                  // Only show "edited" if the difference is more than 2 seconds
                  return diffSeconds > 2 && (
                    <span className="inline-flex items-center gap-0.5 text-muted-foreground" title="This note was edited">
                      <Pencil className="h-3 w-3" />
                      <span className="ml-0.5">edited</span>
                    </span>
                  )
                })()}
              </p>
            </div>
            {note.content && (
              <div className="leading-relaxed" style={{ marginTop: '-0.5rem', paddingTop: '1.25rem' }}>
                {renderNoteContent}
              </div>
            )}

            {/* Attachments */}
            {hasAttachments && (
              <div className={cn("flex flex-wrap gap-2", note.content && "mt-3")}>
                {attachments.map((attachment) => (
                  <div key={attachment.id}>
                    {isImageType(attachment.file_type) ? (
                      <a href={attachment.file_url} target="_blank" rel="noopener noreferrer">
                        <img
                          src={attachment.file_url}
                          alt={attachment.file_name}
                          className="max-w-full max-h-96 rounded-lg border cursor-pointer hover:opacity-90 transition-opacity"
                          onError={() => {
                            console.error('Failed to load attachment image:', attachment.file_url)
                          }}
                        />
                      </a>
                    ) : (
                      <a
                        href={attachment.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-muted/50 hover:bg-muted transition-colors text-sm"
                      >
                        <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate max-w-[200px]">{attachment.file_name}</span>
                        <span className="text-xs text-muted-foreground flex-shrink-0">{formatFileSize(attachment.file_size)}</span>
                        <Download className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Legacy image fallback */}
            {hasLegacyImage && (
              <div className={note.content ? "mt-3" : ""}>
                <img
                  src={note.image_url}
                  alt="Note attachment"
                  className="max-w-full max-h-96 rounded-lg border"
                  onError={() => {
                    console.error('Failed to load note image:', note.image_url)
                  }}
                />
              </div>
            )}
          </div>
          {showMenu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
                {note.can_edit && (
                  <DropdownMenuItem
                    onSelect={() => {
                      onStartEdit(note)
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
                        onDeleteNote(note.id)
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
      </CardContent>
    </Card>
  )
}
