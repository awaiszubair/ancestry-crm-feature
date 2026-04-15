import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { MessageSquare, PhoneCall, Send, Search, X } from 'lucide-react'

interface Property {
  id: number
  property_address?: string
  property_owner_name_attom?: string
  property_owner_name_re_api?: string
  [key: string]: any
}

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  id: number
  name?: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
}

interface NewCommunicationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  commMode: 'sms' | 'call'
  onCommModeChange: (mode: 'sms' | 'call') => void
  selectedPropertyId: string
  selectedPropertyDisplay: string
  propertySearchQuery: string
  showPropertyDropdown: boolean
  filteredProperties: Property[]
  properties: Property[]
  heirs: Heir[]
  loadingHeirs: boolean
  selectedHeirId: string
  selectedPhoneNumber: string
  smsMessage: string
  sending: boolean
  onPropertySearchChange: (value: string) => void
  onShowPropertyDropdownChange: (show: boolean) => void
  onSelectProperty: (propertyId: string, property: Property) => void
  onClearPropertySelection: () => void
  onSelectedHeirIdChange: (value: string) => void
  onSelectedPhoneNumberChange: (value: string) => void
  onSmsMessageChange: (value: string) => void
  onSendSms: () => void
  onMakeCall: () => void
  getPropertyOwnerName: (prop: Property) => string
  getPropertyFullAddress: (prop: Property) => string
}

export function NewCommunicationDialog({
  open,
  onOpenChange,
  commMode,
  onCommModeChange,
  selectedPropertyId,
  selectedPropertyDisplay,
  propertySearchQuery,
  showPropertyDropdown,
  filteredProperties,
  properties,
  heirs,
  loadingHeirs,
  selectedHeirId,
  selectedPhoneNumber,
  smsMessage,
  sending,
  onPropertySearchChange,
  onShowPropertyDropdownChange,
  onSelectProperty,
  onClearPropertySelection,
  onSelectedHeirIdChange,
  onSelectedPhoneNumberChange,
  onSmsMessageChange,
  onSendSms,
  onMakeCall,
  getPropertyOwnerName,
  getPropertyFullAddress
}: NewCommunicationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Communication</DialogTitle>
          <DialogDescription>
            Select a property and heir to send an SMS or make a call.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex gap-2">
            <Button
              variant={commMode === 'sms' ? 'default' : 'outline'}
              className="flex-1 cursor-pointer"
              onClick={() => onCommModeChange('sms')}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              SMS
            </Button>
            <Button
              variant={commMode === 'call' ? 'default' : 'outline'}
              className="flex-1 cursor-pointer"
              onClick={() => onCommModeChange('call')}
            >
              <PhoneCall className="h-4 w-4 mr-2" />
              Call
            </Button>
          </div>

          <div className="space-y-2">
            <Label>Property</Label>
            <div className="relative">
              {selectedPropertyId ? (
                <div className="flex items-center gap-2 p-2 border rounded-md bg-slate-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {(() => {
                        const prop = properties.find(p => p.id.toString() === selectedPropertyId)
                        return prop ? getPropertyOwnerName(prop) : ''
                      })()}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {(() => {
                        const prop = properties.find(p => p.id.toString() === selectedPropertyId)
                        return prop ? getPropertyFullAddress(prop) : ''
                      })()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClearPropertySelection}
                    className="h-6 w-6 p-0 hover:bg-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by owner name or address..."
                      value={propertySearchQuery}
                      onChange={(e) => {
                        onPropertySearchChange(e.target.value)
                        onShowPropertyDropdownChange(true)
                      }}
                      onFocus={() => onShowPropertyDropdownChange(true)}
                      onBlur={() => {
                        setTimeout(() => onShowPropertyDropdownChange(false), 200)
                      }}
                      className="pl-10"
                    />
                  </div>
                  
                  {showPropertyDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-64 overflow-auto">
                      {filteredProperties.length > 0 ? (
                        filteredProperties.map((prop) => (
                          <button
                            key={prop.id}
                            type="button"
                            onClick={() => onSelectProperty(prop.id.toString(), prop)}
                            className="w-full px-3 py-2 text-left hover:bg-slate-100 transition-colors border-b last:border-b-0"
                          >
                            <p className="text-sm font-medium text-slate-900">
                              {getPropertyOwnerName(prop)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {getPropertyFullAddress(prop)}
                            </p>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                          {propertySearchQuery.trim() 
                            ? 'No properties found matching your search' 
                            : 'Start typing to search properties...'}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Heir</Label>
            <Select 
              value={selectedHeirId} 
              onValueChange={(value) => {
                onSelectedHeirIdChange(value)
                onSelectedPhoneNumberChange('') // Reset phone selection when heir changes
              }}
              disabled={!selectedPropertyId || loadingHeirs}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  loadingHeirs ? "Loading heirs..." : 
                  !selectedPropertyId ? "Select a property first" : 
                  "Select an heir"
                } />
              </SelectTrigger>
              <SelectContent>
                {heirs.map((heir) => {
                  // Get valid phone numbers (not marked as bad)
                  const validPhones = heir.phone_numbers?.filter(pn => !pn.is_bad && pn.phone) || []
                  const hasValidPhone = validPhones.length > 0 || (heir.phone && !heir.phone_numbers?.some(pn => pn.phone === heir.phone && pn.is_bad))
                  
                  return (
                    <SelectItem 
                      key={heir.id} 
                      value={heir.id.toString()}
                      disabled={!hasValidPhone}
                    >
                      <div className="flex items-center gap-2">
                        <span>{heir.name}</span>
                        {hasValidPhone ? (
                          <span className="text-xs text-muted-foreground">
                            ({validPhones.length > 0 ? `${validPhones.length} phone${validPhones.length > 1 ? 's' : ''}` : '1 phone'})
                          </span>
                        ) : (
                          <span className="text-xs text-red-500">(No valid phone)</span>
                        )}
                      </div>
                    </SelectItem>
                  )
                })}
                {heirs.length === 0 && selectedPropertyId && !loadingHeirs && (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No heirs found for this property
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedHeirId && (() => {
            const selectedHeir = heirs.find(h => h.id.toString() === selectedHeirId)
            if (!selectedHeir) return null
            
            // Debug: Log the heir data
            console.log('Selected heir:', {
              id: selectedHeir.id,
              name: selectedHeir.name,
              phone: selectedHeir.phone,
              phone_numbers: selectedHeir.phone_numbers,
              has_phone_numbers: !!selectedHeir.phone_numbers,
              phone_numbers_length: selectedHeir.phone_numbers?.length || 0
            })
            
            // Get all valid phone numbers (not marked as bad)
            const validPhones = (selectedHeir.phone_numbers || []).filter((pn: any) => !pn.is_bad && pn.phone && pn.phone.trim())
            
            // Check if legacy phone exists and is not marked as bad in phone_numbers
            const legacyPhoneInNumbers = selectedHeir.phone_numbers?.some((pn: any) => pn.phone === selectedHeir.phone && pn.is_bad)
            const legacyPhone = selectedHeir.phone && !legacyPhoneInNumbers && selectedHeir.phone.trim()
              ? selectedHeir.phone
              : null
            
            // Combine valid phone numbers with legacy phone if it exists and isn't already in the list
            const allValidPhones: Array<{ phone: string; is_bad?: boolean; id?: number }> = [...validPhones]
            if (legacyPhone && !allValidPhones.some(pn => pn.phone === legacyPhone)) {
              allValidPhones.push({ phone: legacyPhone, is_bad: false })
            }
            
            console.log('All valid phones:', allValidPhones)
            
            if (allValidPhones.length === 0) {
              return (
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <div className="text-sm text-muted-foreground p-2 border rounded-md bg-muted/50">
                    No valid phone numbers available for this heir. Please add a phone number in the Heirs tab.
                  </div>
                </div>
              )
            }
            
            // If only one phone number, auto-select it
            if (allValidPhones.length === 1 && !selectedPhoneNumber) {
              onSelectedPhoneNumberChange(allValidPhones[0].phone)
            }
            
            return (
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Select 
                  value={selectedPhoneNumber} 
                  onValueChange={onSelectedPhoneNumberChange}
                  disabled={!selectedHeirId || allValidPhones.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={
                      allValidPhones.length === 0 
                        ? "No valid phone numbers" 
                        : "Select a phone number"
                    } />
                  </SelectTrigger>
                  <SelectContent>
                    {allValidPhones.map((pn, idx) => (
                      <SelectItem 
                        key={pn.id || idx} 
                        value={pn.phone}
                      >
                        {pn.phone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )
          })()}

          {commMode === 'sms' && (
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Type your message here..."
                value={smsMessage}
                onChange={(e) => onSmsMessageChange(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground text-right">
                {smsMessage.length}/160 characters
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={commMode === 'sms' ? onSendSms : onMakeCall}
            disabled={sending || !selectedHeirId || !selectedPhoneNumber || (commMode === 'sms' && !smsMessage.trim())}
            className="cursor-pointer"
          >
            {sending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                {commMode === 'sms' ? 'Sending...' : 'Connecting...'}
              </>
            ) : (
              <>
                {commMode === 'sms' ? (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send SMS
                  </>
                ) : (
                  <>
                    <PhoneCall className="h-4 w-4 mr-2" />
                    Make Call
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

