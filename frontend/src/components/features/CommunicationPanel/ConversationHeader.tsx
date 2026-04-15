import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PhoneCall } from 'lucide-react'
import { formatPhoneForDisplay, formatPhoneNumber } from '@/utils/phoneFormatter'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  name: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
}

interface ConversationHeaderProps {
  selectedHeir: Heir | null
  getInitials: (name?: string) => string
  onMakeCall: () => void
  selectedPhoneNumber?: string
  onPhoneNumberChange?: (phone: string) => void
  getAllValidPhoneNumbers?: (heir: Heir | null) => Array<{ phone: string; is_bad: boolean; id?: number }>
}

// Helper to get first valid phone number from heir
function getValidPhoneNumber(heir: Heir | null): string | null {
  if (!heir) return null
  
  // First check phone_numbers for valid numbers (not marked as bad)
  if (heir.phone_numbers && heir.phone_numbers.length > 0) {
    const validNumber = heir.phone_numbers.find(pn => !pn.is_bad && pn.phone && pn.phone.trim())
    if (validNumber) {
      return validNumber.phone
    }
  }
  
  // Fallback to legacy phone field if it's not marked as bad in phone_numbers
  if (heir.phone) {
    const isBadInNumbers = heir.phone_numbers?.some(pn => pn.phone === heir.phone && pn.is_bad)
    if (!isBadInNumbers) {
      return heir.phone
    }
  }
  
  return null
}

export function ConversationHeader({
  selectedHeir,
  getInitials,
  onMakeCall,
  selectedPhoneNumber = '',
  onPhoneNumberChange,
  getAllValidPhoneNumbers
}: ConversationHeaderProps) {
  if (!selectedHeir) return null

  // Get all valid phone numbers
  const validPhones = getAllValidPhoneNumbers 
    ? getAllValidPhoneNumbers(selectedHeir)
    : (() => {
        const phones: Array<{ phone: string; is_bad: boolean; id?: number }> = []
        if (selectedHeir.phone_numbers) {
          phones.push(...selectedHeir.phone_numbers.filter(pn => !pn.is_bad && pn.phone))
        }
        if (selectedHeir.phone && !selectedHeir.phone_numbers?.some(pn => pn.phone === selectedHeir.phone && pn.is_bad)) {
          if (!phones.some(pn => pn.phone === selectedHeir.phone)) {
            phones.push({ phone: selectedHeir.phone, is_bad: false })
          }
        }
        return phones
      })()

  // Use selected phone or first valid phone
  const displayPhone = selectedPhoneNumber || (validPhones.length > 0 ? validPhones[0].phone : null)
  const hasMultiplePhones = validPhones.length > 1

  return (
    <div className="px-4 py-3 border-b bg-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar className="h-9 w-9 flex-shrink-0">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {getInitials(selectedHeir.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm">{selectedHeir.name}</h3>
            {hasMultiplePhones && onPhoneNumberChange ? (
              <Select 
                value={selectedPhoneNumber || validPhones[0]?.phone || ''} 
                onValueChange={onPhoneNumberChange}
              >
                <SelectTrigger className="h-6 text-xs mt-0.5 w-auto min-w-[140px]">
                  <SelectValue>
                    {displayPhone ? formatPhoneNumber(displayPhone) : 'No phone number'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {validPhones.map((pn, idx) => (
                    <SelectItem key={`phone-${idx}`} value={pn.phone}>
                      {formatPhoneNumber(pn.phone)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-xs text-muted-foreground">
                {displayPhone ? formatPhoneForDisplay(displayPhone) : 'No phone number'}
              </p>
            )}
          </div>
        </div>
        {displayPhone && (
          <Button 
            size="sm" 
            onClick={onMakeCall}
            className="cursor-pointer flex-shrink-0"
          >
            <PhoneCall className="h-4 w-4 mr-2" />
            Call
          </Button>
        )}
      </div>
    </div>
  )
}

