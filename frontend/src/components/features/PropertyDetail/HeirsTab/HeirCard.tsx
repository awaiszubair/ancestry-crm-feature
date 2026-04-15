import { Button } from '@/components/ui/button'
import { Edit, Trash2, XCircle, MessageSquare, ChevronDown, Smartphone } from 'lucide-react'
import { formatPhoneNumber } from '@/utils/phoneFormatter'
import { useSearchParams } from 'react-router-dom'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '@/config'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface HeirEmail {
  id?: number
  email: string
  is_bad: boolean
  notes?: string
}

export interface Heir {
  id: number
  name: string
  relationship?: string
  relationship_label?: string
  age?: number
  states?: string
  address?: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
  emails?: HeirEmail[]
  notes?: string
  percentage?: number
  is_deceased: boolean
  contact_status?: string
  contact_status_display?: string
  next_responsible_person_name?: string
}

interface HeirCardProps {
  heir: Heir
  onEdit: (heir: Heir) => void
  onDelete: (heir: Heir) => void
  onHeirUpdate?: () => void
  onOpenSms?: (heir: Heir, initialPhone?: string) => void
  readOnly?: boolean
  compact?: boolean
  dense?: boolean
}

const statusOptions = [
  { value: '', label: '' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'contact_made', label: 'Contact Made' },
  { value: 'do_not_call', label: 'Do Not Call' },
]

function getValidPhones(heir: Heir): Array<{ phone: string; is_bad: boolean; id?: number }> {
  const phoneNumbers = Array.isArray(heir.phone_numbers) ? heir.phone_numbers : []
  const valid = phoneNumbers.filter((pn: HeirPhoneNumber) => !pn.is_bad)
  if (heir.phone && !valid.some((pn: HeirPhoneNumber) => pn.phone === heir.phone)) {
    valid.push({ phone: heir.phone, is_bad: false })
  }
  return valid
}

export function HeirCard({ heir, onEdit, onDelete, onHeirUpdate, onOpenSms, readOnly = false, compact = false, dense = false }: HeirCardProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [updatingContactStatus, setUpdatingContactStatus] = useState(false)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const validPhones = getValidPhones(heir)

  const handleOpenCommunication = () => {
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', 'communication')
    newParams.set('heirId', heir.id.toString())
    setSearchParams(newParams, { replace: true })
  }

  const handleContactStatusChange = async (value: string) => {
    try {
      setUpdatingContactStatus(true)
      setPopoverOpen(false)
      await axios.put(`${API_URL}/heirs/${heir.id}/`, {
        contact_status: value
      }, {
        withCredentials: true,
      })
      onHeirUpdate?.()
    } catch (error: any) {
      console.error('Error updating contact status:', error)
    } finally {
      setUpdatingContactStatus(false)
    }
  }

  const currentStatus = heir.contact_status ?? ''
  const currentStatusLabel = statusOptions.find(opt => opt.value === currentStatus)?.label ?? ''

  return (
    <div className={`border ${compact ? 'rounded-lg p-3' : dense ? 'rounded-lg p-3' : 'rounded-lg p-4'} ${heir.is_deceased ? 'bg-muted/30' : ''}`}>
      <div className={`flex items-center justify-between relative ${compact || dense ? 'mb-2' : 'mb-3'}`}>
        <div className="flex-1 min-w-0">
          <div className={`flex items-center gap-2 flex-wrap ${compact || dense ? 'mb-1.5' : 'mb-2'}`}>
            <h3 className={compact ? 'font-semibold text-sm truncate' : dense ? 'font-semibold text-sm truncate' : 'font-semibold text-lg'}>{heir.name}</h3>
            {heir.is_deceased && (
              <span className={compact ? 'text-xs px-1.5 py-0.5 bg-red-100 text-red-800 rounded' : 'text-xs px-2 py-1 bg-red-100 text-red-800 rounded'}>
                Deceased
              </span>
            )}
            {heir.percentage && (
              <span className={compact ? 'text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded font-medium' : 'text-xs px-2 py-1 bg-primary/10 text-primary rounded font-medium'}>
                {(parseFloat(String(heir.percentage)) * 100).toFixed(2)}%
              </span>
            )}
          </div>
          {heir.relationship_label && (
            <div className={compact || dense ? 'text-xs text-muted-foreground mb-1.5' : 'text-sm text-muted-foreground mb-2'}>
              <span className="font-medium">Relationship:</span> {heir.relationship_label}
            </div>
          )}
        </div>
        <div className="absolute left-1/2 -translate-x-1/2">
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <button
                disabled={updatingContactStatus}
                className={compact ? 'inline-flex items-center gap-1 rounded-full border border-input bg-secondary text-secondary-foreground px-2 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer hover:bg-secondary/80 disabled:opacity-50' : 'inline-flex items-center gap-1.5 rounded-full border border-input bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed'}
              >
                {currentStatusLabel}
                <ChevronDown className="h-3 w-3 opacity-50" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-1" align="center">
              <div className="flex flex-col">
                {statusOptions.map((option) => (
                  <button
                    key={option.value || '__empty__'}
                    onClick={() => handleContactStatusChange(option.value)}
                    disabled={updatingContactStatus}
                    className={`w-full text-left px-2 py-1.5 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground transition-colors ${
                      currentStatus === option.value ? 'bg-accent font-medium' : ''
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className={compact ? 'flex items-center gap-0.5' : 'flex items-center gap-1'}>
          {validPhones.length > 0 && onOpenSms && (
            <Button variant="ghost" size="icon" onClick={() => onOpenSms(heir)} className={compact ? 'h-6 w-6 cursor-pointer' : 'cursor-pointer'} title="Send SMS">
              <Smartphone className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={handleOpenCommunication} className={compact ? 'h-6 w-6 cursor-pointer' : 'cursor-pointer'} title="Open Communication">
            <MessageSquare className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
          </Button>
          {!readOnly && (
            <>
              <Button variant="ghost" size="icon" onClick={() => onEdit(heir)} className={compact ? 'h-6 w-6 cursor-pointer' : 'cursor-pointer'} title="Edit Heir">
                <Edit className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => onDelete(heir)} className={compact ? 'h-6 w-6 cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10' : 'cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10'} title="Delete Heir">
                <Trash2 className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
              </Button>
            </>
          )}
        </div>
      </div>
      <div className={compact ? 'grid grid-cols-1 md:grid-cols-3 gap-2 text-xs' : dense ? 'grid grid-cols-1 md:grid-cols-3 gap-2 text-xs' : 'grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'}>
        {heir.age && (
          <div>
            <span className="text-muted-foreground">Age:</span>{' '}
            <span className="font-medium">{heir.age} Years Old</span>
          </div>
        )}
        {heir.states && (
          <div>
            <span className="text-muted-foreground">States:</span>{' '}
            <span className="font-medium">({heir.states})</span>
          </div>
        )}
        {heir.address && (
          <div className="md:col-span-2">
            <span className="text-muted-foreground">Address:</span>{' '}
            <span className="font-medium">{heir.address}</span>
          </div>
        )}
        {(() => {
          // Get all phone numbers from phone_numbers array
          const phoneNumbers = Array.isArray(heir.phone_numbers) ? heir.phone_numbers : []
          
          // Check if legacy phone exists and isn't already in phone_numbers
          const legacyPhone = heir.phone
          const legacyPhoneInNumbers = legacyPhone && phoneNumbers.some((pn: any) => pn.phone === legacyPhone)
          const allPhones: Array<{ phone: string; is_bad: boolean; id?: number }> = [...phoneNumbers]
          
          // Add legacy phone if it exists and isn't in the list
          if (legacyPhone && !legacyPhoneInNumbers) {
            // Check if legacy phone is marked as bad in phone_numbers
            const isLegacyBad = phoneNumbers.some((pn: any) => pn.phone === legacyPhone && pn.is_bad)
            allPhones.push({ phone: legacyPhone, is_bad: isLegacyBad })
          }
          
          if (allPhones.length === 0) return null
          
          // Use "Phones:" (plural) if we have phone_numbers array (new system), otherwise "Phone:" (singular) for legacy only
          // Check if phone_numbers was provided (even if empty) vs undefined
          const hasPhoneNumbersArray = heir.phone_numbers !== undefined
          const usePlural = hasPhoneNumbersArray || allPhones.length > 1
          
          return (
            <div className="md:col-span-2">
              <span className={compact || dense ? 'text-muted-foreground text-xs' : 'text-muted-foreground'}>Phone{usePlural ? 's' : ''}:</span>{' '}
              <div className={compact || dense ? 'flex flex-wrap gap-1.5 mt-1' : 'flex flex-wrap gap-2 mt-1'}>
                {allPhones.map((pn, idx) => (
                  <div key={`phone-${pn.id ?? idx}`} className="flex items-center gap-1.5">
                    {!pn.is_bad ? (
                      onOpenSms ? (
                        <button
                          type="button"
                          onClick={() => onOpenSms(heir, pn.phone)}
                          className="text-primary hover:underline font-medium cursor-pointer text-left"
                          title="Send SMS to this number"
                        >
                          {formatPhoneNumber(pn.phone)}
                        </button>
                      ) : (
                        <a
                          href={`tel:${pn.phone}`}
                          className="text-primary hover:underline font-medium"
                        >
                          {formatPhoneNumber(pn.phone)}
                        </a>
                      )
                    ) : (
                      <span className="text-muted-foreground line-through font-medium">
                        {formatPhoneNumber(pn.phone)}
                      </span>
                    )}
                    {pn.is_bad && (
                      <XCircle 
                        className="h-4 w-4 text-destructive flex-shrink-0" 
                        title="Bad number - will not be used for calls or SMS"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
        {(() => {
          // Get all email addresses from emails array
          const emails = Array.isArray(heir.emails) ? heir.emails : []
          
          if (emails.length === 0) return null
          
          return (
            <div className="md:col-span-2">
              <span className={compact || dense ? 'text-muted-foreground text-xs' : 'text-muted-foreground'}>Email{emails.length > 1 ? 's' : ''}:</span>{' '}
              <div className={compact || dense ? 'flex flex-wrap gap-1.5 mt-1' : 'flex flex-wrap gap-2 mt-1'}>
                {emails.map((em, idx) => (
                  <div key={`email-${em.id ?? idx}`} className="flex items-center gap-1.5">
                    {!em.is_bad ? (
                      <a 
                        href={`mailto:${em.email}`} 
                        className="text-primary hover:underline font-medium"
                      >
                        {em.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground line-through font-medium">
                        {em.email}
                      </span>
                    )}
                    {em.is_bad && (
                      <XCircle 
                        className="h-4 w-4 text-destructive flex-shrink-0" 
                        title="Bad email - will not be used for communications"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
        {heir.is_deceased && heir.next_responsible_person_name && (
          <div className="md:col-span-2">
            <span className={compact || dense ? 'text-muted-foreground text-xs' : 'text-muted-foreground'}>Next Responsible Person:</span>{' '}
            <span className={compact || dense ? 'font-medium text-primary text-xs' : 'font-medium text-primary'}>{heir.next_responsible_person_name}</span>
          </div>
        )}
      </div>
      {heir.notes && (
        <div className={compact || dense ? 'mt-2 pt-2 border-t' : 'mt-3 pt-3 border-t'}>
          <div className={compact || dense ? 'text-xs' : 'text-sm'}>
            <span className="text-muted-foreground">Notes:</span>
            <div className={compact ? 'mt-1 text-muted-foreground whitespace-pre-wrap' : 'mt-1 text-muted-foreground whitespace-pre-wrap'}>{heir.notes}</div>
          </div>
        </div>
      )}
    </div>
  )
}


