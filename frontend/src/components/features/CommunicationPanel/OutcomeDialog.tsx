import React from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const outcomeOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'successful', label: 'Delivered' },
  { value: 'no_response', label: 'No Response' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'callback_requested', label: 'Callback Requested' },
  { value: 'wrong_number', label: 'Wrong Number' },
  { value: 'voicemail', label: 'Left Voicemail' },
  { value: 'do_not_contact', label: 'Do Not Contact' },
]

interface OutcomeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  outcomeValue: string
  outcomeNotes: string
  savingOutcome: boolean
  onOutcomeValueChange: (value: string) => void
  onOutcomeNotesChange: (value: string) => void
  onUpdate: () => void
}

export function OutcomeDialog({
  open,
  onOpenChange,
  outcomeValue,
  outcomeNotes,
  savingOutcome,
  onOutcomeValueChange,
  onOutcomeNotesChange,
  onUpdate
}: OutcomeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Communication Outcome</DialogTitle>
          <DialogDescription>
            Record the result of this communication attempt.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Outcome</label>
            <Select value={outcomeValue} onValueChange={onOutcomeValueChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select outcome" />
              </SelectTrigger>
              <SelectContent>
                {outcomeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes (optional)</label>
            <Textarea
              placeholder="Add any notes about this communication..."
              value={outcomeNotes}
              onChange={(e) => onOutcomeNotesChange(e.target.value)}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={onUpdate} 
            disabled={savingOutcome || !outcomeValue}
            className="cursor-pointer"
          >
            {savingOutcome ? 'Saving...' : 'Save Outcome'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


