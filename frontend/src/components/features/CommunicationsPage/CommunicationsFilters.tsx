import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, X } from 'lucide-react'

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'initiated', label: 'Initiated' },
  { value: 'sent', label: 'Sent' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
]

interface CommunicationsFiltersProps {
  twilioConfigured: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  filterType: string
  onFilterTypeChange: (value: string) => void
  filterStatus: string
  onFilterStatusChange: (value: string) => void
  filterProperty: string
  onFilterPropertyChange: (value: string) => void
  filterOutcome: string
  onFilterOutcomeChange: (value: string) => void
  filterAssignedTo: string
  onFilterAssignedToChange: (value: string) => void
  properties: Array<{ id: number; property_address?: string; [key: string]: any }>
  users: Array<{ id: number; email: string; [key: string]: any }>
  onClearFilters: () => void
}

const outcomeOptions = [
  { value: 'all', label: 'All Outcomes' },
  { value: 'pending', label: 'Pending' },
  { value: 'successful', label: 'Delivered' },
  { value: 'no_response', label: 'No Response' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'callback_requested', label: 'Callback' },
  { value: 'wrong_number', label: 'Wrong Number' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'do_not_contact', label: 'Do Not Contact' },
]

export function CommunicationsFilters({
  twilioConfigured,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  filterStatus,
  onFilterStatusChange,
  filterProperty,
  onFilterPropertyChange,
  filterOutcome,
  onFilterOutcomeChange,
  filterAssignedTo,
  onFilterAssignedToChange,
  properties,
  users,
  onClearFilters
}: CommunicationsFiltersProps) {
  if (!twilioConfigured) return null

  const hasActiveFilters = searchQuery || filterType !== 'all' || filterStatus !== 'all' || 
    filterOutcome !== 'all' || filterAssignedTo !== 'all' || filterProperty !== 'all'

  return (
    <div className="px-6 pb-4 pt-2 border-t border-slate-100 bg-slate-50/50">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[280px] max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by heir, phone, or message content..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 bg-white border-slate-200 h-9"
            />
          </div>
        </div>

        <Select value={filterStatus} onValueChange={onFilterStatusChange}>
          <SelectTrigger className="w-[130px] h-9 bg-white border-slate-200">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterType} onValueChange={onFilterTypeChange}>
          <SelectTrigger className="w-[120px] h-9 bg-white border-slate-200">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="sms">SMS</SelectItem>
            <SelectItem value="call">Call</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterOutcome} onValueChange={onFilterOutcomeChange}>
          <SelectTrigger className="w-[140px] h-9 bg-white border-slate-200">
            <SelectValue placeholder="Outcome" />
          </SelectTrigger>
          <SelectContent>
            {outcomeOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterProperty} onValueChange={onFilterPropertyChange}>
          <SelectTrigger className="w-[160px] h-9 bg-white border-slate-200">
            <SelectValue placeholder="Property" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Properties</SelectItem>
            {properties.map((prop) => (
              <SelectItem key={prop.id} value={prop.id.toString()}>
                {prop.property_address || `Property ${prop.id}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterAssignedTo} onValueChange={onFilterAssignedToChange}>
          <SelectTrigger className="w-[140px] h-9 bg-white border-slate-200">
            <SelectValue placeholder="Assigned To" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            {users.map((u) => (
              <SelectItem key={u.id} value={u.id.toString()}>
                {u.email?.split('@')[0] || `User ${u.id}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-9 text-xs text-muted-foreground cursor-pointer"
          >
            <X className="h-3 w-3 mr-1" />
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}


