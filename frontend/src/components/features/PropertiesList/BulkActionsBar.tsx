import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip'
import { Trash2, X, Archive, ChevronDown, Check, Minus } from 'lucide-react'

const ENRICHMENT_OPTIONS = [
  { value: 'attom', label: 'Pre-Data API' },
  { value: 'reapi', label: 'RE API' },
  { value: 'doxpop', label: 'Court Records API' },
  { value: 'enformion', label: 'Skip Trace API' },
]

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'hot_lead', label: 'Hot Lead' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'contact_made', label: 'Contact Made' },
  { value: 'under_contract', label: 'Under Contract' },
]

type AssignAction = 'add' | 'remove'

interface BulkActionsBarProps {
  selectedCount: number
  usersList: Array<{ id: number; name?: string; email: string }>
  bulkActionLoading: boolean
  onClearSelection: () => void
  onBulkStatusChange: (status: string) => void
  onBulkAssignedToChange: (toAdd: string[], toRemove: string[]) => void
  onBulkEnrichment: (apiNames: string[]) => void
  onBulkArchive: () => void
  onBulkDelete: () => void
}

export function BulkActionsBar({
  selectedCount,
  usersList,
  bulkActionLoading,
  onClearSelection,
  onBulkStatusChange,
  onBulkAssignedToChange,
  onBulkEnrichment,
  onBulkArchive,
  onBulkDelete,
}: BulkActionsBarProps) {
  const [selectedEnrichmentApis, setSelectedEnrichmentApis] = useState<string[]>([])
  const [assigneeActions, setAssigneeActions] = useState<Record<string, AssignAction>>({})
  const [assignOpen, setAssignOpen] = useState(false)
  const [enrichOpen, setEnrichOpen] = useState(false)

  if (selectedCount === 0) return null

  const handleRunEnrichment = () => {
    onBulkEnrichment(selectedEnrichmentApis)
    setSelectedEnrichmentApis([])
    setEnrichOpen(false)
  }

  const handleAssign = () => {
    const toAdd: string[] = []
    const toRemove: string[] = []
    for (const [userId, action] of Object.entries(assigneeActions)) {
      if (action === 'add') toAdd.push(userId)
      else if (action === 'remove') toRemove.push(userId)
    }
    onBulkAssignedToChange(toAdd, toRemove)
    setAssigneeActions({})
    setAssignOpen(false)
  }

  const cycleAssignee = (userId: string) => {
    setAssigneeActions((prev) => {
      const current = prev[userId]
      const next = { ...prev }
      if (!current) {
        next[userId] = 'add'
      } else if (current === 'add') {
        next[userId] = 'remove'
      } else {
        delete next[userId]
      }
      return next
    })
  }

  const toggleEnrichmentApi = (value: string) => {
    setSelectedEnrichmentApis((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  const hasAssignActions = Object.keys(assigneeActions).length > 0

  return (
    <div className="mb-4">
      <div className="bg-muted/50 border rounded-lg p-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium whitespace-nowrap">
              {selectedCount} selected
            </span>
            <Button variant="ghost" size="sm" onClick={onClearSelection}>
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {/* Status dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={bulkActionLoading}>
                  Status
                  <ChevronDown className="ml-1 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Change Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {STATUS_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onSelect={() => onBulkStatusChange(opt.value)}
                  >
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Assign To dropdown — tri-state: neutral → add → remove → neutral */}
            <DropdownMenu open={assignOpen} onOpenChange={setAssignOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={bulkActionLoading}>
                  Assign To
                  <ChevronDown className="ml-1 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Assign To</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {usersList.map((user) => {
                  const action = assigneeActions[user.id.toString()]
                  return (
                    <DropdownMenuItem
                      key={user.id}
                      onSelect={(e) => e.preventDefault()}
                      onClick={() => cycleAssignee(user.id.toString())}
                      className="cursor-pointer"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center mr-2">
                        {action === 'add' && <Check className="h-4 w-4 text-green-600" />}
                        {action === 'remove' && <Minus className="h-4 w-4 text-red-500" />}
                      </span>
                      <span className={action === 'remove' ? 'text-red-500 line-through' : undefined}>
                        {user.name || user.email}
                      </span>
                    </DropdownMenuItem>
                  )
                })}
                <DropdownMenuSeparator />
                <div className="p-1">
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={!hasAssignActions}
                    onClick={handleAssign}
                  >
                    Apply
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Enrich dropdown */}
            <DropdownMenu open={enrichOpen} onOpenChange={setEnrichOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={bulkActionLoading}>
                  Enrich
                  <ChevronDown className="ml-1 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Enrichment APIs</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ENRICHMENT_OPTIONS.map((opt) => (
                  <DropdownMenuCheckboxItem
                    key={opt.value}
                    checked={selectedEnrichmentApis.includes(opt.value)}
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={() => toggleEnrichmentApi(opt.value)}
                  >
                    {opt.label}
                  </DropdownMenuCheckboxItem>
                ))}
                <DropdownMenuSeparator />
                <div className="p-1">
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={selectedEnrichmentApis.length === 0}
                    onClick={handleRunEnrichment}
                  >
                    Run Enrichment
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Archive icon button */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={onBulkArchive}
                    disabled={bulkActionLoading}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Archive</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {/* Delete icon button */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={onBulkDelete}
                    disabled={bulkActionLoading}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>
    </div>
  )
}
