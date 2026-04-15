import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Save, UserPlus, Archive, ArchiveRestore } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { getStatusColor, getStatusLabel, getLeadTypeColor, getLeadTypeLabel } from '@/utils/propertyUtils'
import { cn } from '@/lib/utils'

interface PropertyDetailHeaderProps {
  ownerName: string
  editing: boolean
  saving: boolean
  saveError: string
  onEdit: () => void
  onSave: () => void
  onCancel: () => void
  onBack: () => void
  // Status & Assignment props
  property: any
  loadingUsers: boolean
  usersList: Array<{ id: number; name?: string; email: string }>
  onStatusChange: (value: string) => void
  onLeadTypeChange: (value: string) => void
  onAssignedToChange: (userIds: number[]) => void
  onArchiveChange: (archived: boolean) => void
}

// Helper function to get user initials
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

export function PropertyDetailHeader({
  ownerName,
  editing,
  saving,
  saveError,
  onEdit,
  onSave,
  onCancel,
  onBack,
  property,
  loadingUsers,
  usersList,
  onStatusChange,
  onLeadTypeChange,
  onAssignedToChange,
  onArchiveChange,
}: PropertyDetailHeaderProps) {
  // Dedupe by id so we never show or send duplicate assignments (e.g. after navigate back)
  const assignedUsers = (property.assigned_to_users || []).filter(
    (u: any, i: number, arr: any[]) => arr.findIndex((x: any) => x.id === u.id) === i
  )
  const assignedUserIds = [...new Set(assignedUsers.map((u: any) => u.id))]

  const handleUserToggle = (userId: number, checked: boolean) => {
    if (checked) {
      if (!assignedUserIds.includes(userId)) {
        onAssignedToChange([...assignedUserIds, userId])
      }
    } else {
      onAssignedToChange(assignedUserIds.filter(id => id !== userId))
    }
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b bg-background backdrop-blur-sm">
        <div className="mx-auto max-w-full px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <Button variant="outline" onClick={onBack} size="sm" className="min-h-[44px]">
                <ArrowLeft className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Back to List</span>
                <span className="sm:hidden">Back</span>
              </Button>
              <h1 className="text-xl sm:text-2xl font-bold truncate flex-1 sm:flex-none">
                {ownerName}
              </h1>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto flex-wrap">
              {/* Archive, Status & Assignment Dropdowns */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Archive / Unarchive - left of status */}
                {property.archived ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-[28px] gap-1.5"
                    onClick={() => onArchiveChange(false)}
                    disabled={saving}
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Unarchive</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[28px] gap-1.5"
                    onClick={() => onArchiveChange(true)}
                    disabled={saving}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Archive</span>
                  </Button>
                )}
                {/* Lead Type Chip with Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div className="cursor-pointer">
                      <Badge className={cn(getLeadTypeColor(property.lead_type), "hover:opacity-80 transition-opacity")}>
                        {getLeadTypeLabel(property.lead_type)}
                      </Badge>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuLabel>Lead Type</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onLeadTypeChange('mf')}
                      className="cursor-pointer"
                    >
                      MF
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onLeadTypeChange('mf_deceased')}
                      className="cursor-pointer"
                    >
                      MF Deceased
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onLeadTypeChange('victim')}
                      className="cursor-pointer"
                    >
                      Victim
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onLeadTypeChange('surplus')}
                      className="cursor-pointer"
                    >
                      Surplus
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onLeadTypeChange('other')}
                      className="cursor-pointer"
                    >
                      Other
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {/* Status Chip with Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div className="cursor-pointer">
                      <Badge className={cn(getStatusColor(property.status || 'new'), "hover:opacity-80 transition-opacity")}>
                        {getStatusLabel(property.status || 'new')}
                      </Badge>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuLabel>Status</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onStatusChange('new')}
                      className="cursor-pointer"
                    >
                      New
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onStatusChange('hot_lead')}
                      className="cursor-pointer"
                    >
                      Hot Lead
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onStatusChange('in_progress')}
                      className="cursor-pointer"
                    >
                      In Progress
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onStatusChange('attempted')}
                      className="cursor-pointer"
                    >
                      Attempted
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onStatusChange('contact_made')}
                      className="cursor-pointer"
                    >
                      Contact Made
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onStatusChange('under_contract')}
                      className="cursor-pointer"
                    >
                      Under Contract
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {/* Dropdown for assignment - triggered by clicking avatars or placeholder */}
                <TooltipProvider delayDuration={300}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <div className="flex items-center gap-1 -space-x-2 cursor-pointer">
                        {assignedUsers.length > 0 ? (
                          <>
                            {assignedUsers.slice(0, 3).map((user: any) => {
                              const displayName = user.name || user.email
                              return (
                                <Tooltip key={user.id}>
                                  <TooltipTrigger asChild>
                                    <Avatar 
                                      className="h-8 w-8 border-2 border-background hover:ring-2 hover:ring-ring transition-all"
                                    >
                                      <AvatarFallback className="text-xs bg-primary text-primary-foreground hover:bg-muted hover:text-foreground transition-colors">
                                        {getInitials(user.name, user.email)}
                                      </AvatarFallback>
                                    </Avatar>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{displayName}</p>
                                  </TooltipContent>
                                </Tooltip>
                              )
                            })}
                            {assignedUsers.length > 3 && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="h-8 w-8 rounded-full border-2 border-background bg-muted flex items-center justify-center text-xs font-medium hover:ring-2 hover:ring-ring transition-all">
                                    +{assignedUsers.length - 3}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{assignedUsers.slice(3).map((u: any) => u.name || u.email).join(', ')}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </>
                        ) : (
                          <div 
                            className="h-8 w-8 rounded-full border-2 border-dashed border-muted-foreground/50 bg-muted/50 flex items-center justify-center hover:border-primary hover:bg-primary/10 transition-all"
                          >
                            <UserPlus className="h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>Assign To</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {usersList.map((user) => {
                        const displayName = user.name || user.email
                        return (
                          <DropdownMenuCheckboxItem
                            key={user.id}
                            checked={assignedUserIds.includes(user.id)}
                            onCheckedChange={(checked) => handleUserToggle(user.id, checked)}
                            disabled={loadingUsers}
                            className="cursor-pointer !cursor-pointer"
                          >
                            <div className="flex items-center gap-2 w-full">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs bg-muted text-foreground">
                                  {getInitials(user.name, user.email)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="flex-1 truncate">{displayName}</span>
                            </div>
                          </DropdownMenuCheckboxItem>
                        )
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TooltipProvider>
              </div>
              {!editing ? (
                <Button onClick={onEdit} className="cursor-pointer min-h-[44px] w-full sm:w-auto" size="sm">
                  <span className="hidden sm:inline">Edit Property</span>
                  <span className="sm:hidden">Edit</span>
                </Button>
              ) : (
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button variant="outline" onClick={onCancel} className="cursor-pointer min-h-[44px] flex-1 sm:flex-none" size="sm">
                    Cancel
                  </Button>
                  <Button onClick={onSave} disabled={saving} className="cursor-pointer min-h-[44px] flex-1 sm:flex-none" size="sm">
                    <Save className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save Changes'}</span>
                    <span className="sm:hidden">{saving ? 'Saving...' : 'Save'}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      {saveError && editing && (
        <div className="mx-auto max-w-full px-4 pt-4">
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <p className="text-sm text-destructive">{saveError}</p>
          </div>
        </div>
      )}
    </>
  )
}

