import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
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
import { Send, Loader2 } from 'lucide-react'
import axios from 'axios'
import { formatPhoneNumber } from '@/utils/phoneFormatter'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  id: number
  name: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
}

interface QuickSMSDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  propertyId: string | undefined
  heirs: Heir[]
  onSuccess?: () => void
}

export function QuickSMSDialog({
  open,
  onOpenChange,
  propertyId,
  heirs,
  onSuccess
}: QuickSMSDialogProps) {
  const [selectedHeirId, setSelectedHeirId] = useState<string>('')
  const [selectedPhoneNumber, setSelectedPhoneNumber] = useState<string>('')
  const [smsMessage, setSmsMessage] = useState('')
  const [sending, setSending] = useState(false)

  // Get valid phone numbers for selected heir
  const getValidPhoneNumbers = (heir: Heir | null): Array<{ phone: string; is_bad: boolean; id?: number }> => {
    if (!heir) return []
    
    const phoneNumbers = Array.isArray(heir.phone_numbers) ? heir.phone_numbers : []
    const validPhones = phoneNumbers.filter((pn: HeirPhoneNumber) => !pn.is_bad)
    
    // Add legacy phone if it exists and isn't in the list
    if (heir.phone) {
      const legacyInNumbers = validPhones.some((pn: HeirPhoneNumber) => pn.phone === heir.phone)
      if (!legacyInNumbers) {
        validPhones.push({ phone: heir.phone, is_bad: false })
      }
    }
    
    return validPhones
  }

  const selectedHeir = heirs.find(h => h.id.toString() === selectedHeirId)
  const validPhoneNumbers = getValidPhoneNumbers(selectedHeir || null)

  // Auto-select first valid phone when heir is selected
  useEffect(() => {
    if (selectedHeir && validPhoneNumbers.length > 0 && !selectedPhoneNumber) {
      setSelectedPhoneNumber(validPhoneNumbers[0].phone)
    } else if (!selectedHeir || validPhoneNumbers.length === 0) {
      setSelectedPhoneNumber('')
    }
  }, [selectedHeirId, selectedHeir, validPhoneNumbers, selectedPhoneNumber])

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setSelectedHeirId('')
      setSelectedPhoneNumber('')
      setSmsMessage('')
    }
  }, [open])

  const handleSendSms = async () => {
    if (!selectedHeirId || !selectedPhoneNumber || !smsMessage.trim() || !propertyId) return

    setSending(true)
    try {
      const response = await axios.post(`${API_URL}/communications/send-sms/`, {
        to_number: selectedPhoneNumber,
        message: smsMessage,
        property_id: propertyId,
        heir_id: selectedHeirId,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        onOpenChange(false)
        setSmsMessage('')
        setSelectedHeirId('')
        setSelectedPhoneNumber('')
        onSuccess?.()
      }
    } catch (error: any) {
      console.error('Error sending SMS:', error)
      alert(error.response?.data?.error || 'Failed to send SMS')
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick SMS</DialogTitle>
          <DialogDescription>
            Send a quick SMS to an heir for this property
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Heir</Label>
            <Select value={selectedHeirId} onValueChange={setSelectedHeirId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose an heir" />
              </SelectTrigger>
              <SelectContent>
                {heirs.map((heir) => {
                  const validPhones = getValidPhoneNumbers(heir)
                  return (
                    <SelectItem key={heir.id} value={heir.id.toString()}>
                      {heir.name} {validPhones.length > 0 && `(${validPhones.length} phone${validPhones.length > 1 ? 's' : ''})`}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          {selectedHeir && validPhoneNumbers.length > 0 && (
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Select value={selectedPhoneNumber} onValueChange={setSelectedPhoneNumber}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a phone number" />
                </SelectTrigger>
                <SelectContent>
                  {validPhoneNumbers.map((pn, idx) => (
                    <SelectItem key={pn.id || idx} value={pn.phone}>
                      {formatPhoneNumber(pn.phone)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedHeir && validPhoneNumbers.length === 0 && (
            <div className="text-sm text-muted-foreground p-2 bg-muted rounded">
              This heir has no valid phone numbers
            </div>
          )}

          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea
              placeholder="Type your message here..."
              value={smsMessage}
              onChange={(e) => setSmsMessage(e.target.value)}
              rows={4}
            />
            <p className="text-xs text-muted-foreground text-right">
              {smsMessage.length}/160 characters
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSendSms}
            disabled={sending || !selectedHeirId || !selectedPhoneNumber || !smsMessage.trim()}
            className="cursor-pointer"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send SMS
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
