import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Save, Trash2, Loader2, Plus, X, Mail, Upload } from 'lucide-react'
import { formatPhoneNumber, unformatPhoneNumber } from '@/utils/phoneFormatter'
import { useState, useEffect } from 'react'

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

interface Heir {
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
}

interface EditHeirDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingHeir: Heir | null
  heirFormData: any
  heirFormErrors?: Record<string, string>
  savingHeir: boolean
  deletingHeir: boolean
  onFormChange: (field: string, value: any) => void
  onSave: () => void
  onDelete: () => void
}

export function EditHeirDialog({
  open,
  onOpenChange,
  editingHeir,
  heirFormData,
  heirFormErrors = {},
  savingHeir,
  deletingHeir,
  onFormChange,
  onSave,
  onDelete
}: EditHeirDialogProps) {
  const [bulkPhoneInput, setBulkPhoneInput] = useState('')
  const [bulkEmailInput, setBulkEmailInput] = useState('')
  const [showBulkPhoneImport, setShowBulkPhoneImport] = useState(false)
  const [showBulkEmailImport, setShowBulkEmailImport] = useState(false)

  // Reset bulk import state when dialog closes
  useEffect(() => {
    if (!open) {
      setBulkPhoneInput('')
      setBulkEmailInput('')
      setShowBulkPhoneImport(false)
      setShowBulkEmailImport(false)
    }
  }, [open])

  // Helper function to parse comma-separated phone numbers
  const parseBulkPhones = (input: string): string[] => {
    return input
      .split(',')
      .map(phone => phone.trim())
      .filter(phone => phone.length > 0)
      .map(phone => unformatPhoneNumber(phone))
      .filter(phone => phone.length >= 10) // Basic validation - at least 10 digits
  }

  // Helper function to parse comma-separated emails
  const parseBulkEmails = (input: string): string[] => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return input
      .split(',')
      .map(email => email.trim().toLowerCase())
      .filter(email => email.length > 0 && emailRegex.test(email))
  }

  // Handle bulk phone import
  const handleBulkPhoneImport = () => {
    if (!bulkPhoneInput.trim()) return
    
    const parsedPhones = parseBulkPhones(bulkPhoneInput)
    if (parsedPhones.length === 0) {
      setBulkPhoneInput('')
      return
    }

    const currentPhones = [...(heirFormData.phone_numbers || [])]
    const existingPhones = new Set(currentPhones.map(pn => pn.phone))
    
    // Add new phones (up to 10 total, avoiding duplicates)
    const newPhones = parsedPhones
      .filter(phone => !existingPhones.has(phone))
      .slice(0, 10 - currentPhones.length)
      .map(phone => ({ phone, is_bad: false }))
    
    if (newPhones.length > 0) {
      onFormChange('phone_numbers', [...currentPhones, ...newPhones])
      setBulkPhoneInput('')
      // Close bulk import if we've reached the limit or if all phones were imported
      if (currentPhones.length + newPhones.length >= 10 || parsedPhones.length === newPhones.length) {
        setShowBulkPhoneImport(false)
      }
    } else {
      // If no new phones were added (all duplicates), clear input but keep section open
      setBulkPhoneInput('')
    }
  }

  // Handle bulk email import
  const handleBulkEmailImport = () => {
    if (!bulkEmailInput.trim()) return
    
    const parsedEmails = parseBulkEmails(bulkEmailInput)
    if (parsedEmails.length === 0) {
      setBulkEmailInput('')
      return
    }

    const currentEmails = [...(heirFormData.emails || [])]
    const existingEmails = new Set(currentEmails.map(e => e.email))
    
    // Add new emails (up to 10 total, avoiding duplicates)
    const newEmails = parsedEmails
      .filter(email => !existingEmails.has(email))
      .slice(0, 10 - currentEmails.length)
      .map(email => ({ email, is_bad: false }))
    
    if (newEmails.length > 0) {
      onFormChange('emails', [...currentEmails, ...newEmails])
      setBulkEmailInput('')
      // Close bulk import if we've reached the limit or if all emails were imported
      if (currentEmails.length + newEmails.length >= 10 || parsedEmails.length === newEmails.length) {
        setShowBulkEmailImport(false)
      }
    } else {
      // If no new emails were added (all duplicates), clear input but keep section open
      setBulkEmailInput('')
    }
  }

  // Debug: Log what we're receiving
  console.log('EditHeirDialog - props:', {
    editingHeir: editingHeir ? {
      id: editingHeir.id,
      name: editingHeir.name,
      phone: editingHeir.phone,
      phone_numbers: editingHeir.phone_numbers,
      phone_numbers_is_array: Array.isArray(editingHeir.phone_numbers),
      emails: editingHeir.emails,
    } : null,
    heirFormData: {
      phone_numbers: heirFormData.phone_numbers,
      phone_numbers_length: Array.isArray(heirFormData.phone_numbers) ? heirFormData.phone_numbers.length : 0,
      phone_numbers_is_array: Array.isArray(heirFormData.phone_numbers),
      emails: heirFormData.emails,
      emails_length: Array.isArray(heirFormData.emails) ? heirFormData.emails.length : 0,
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0 pb-4 border-b">
          <DialogTitle>
            {editingHeir ? `Edit Heir: ${editingHeir.name}` : 'Add New Heir'}
          </DialogTitle>
          <DialogDescription>
            {editingHeir 
              ? 'Update the heir information below.' 
              : 'Fill in the details for the new heir.'}
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 min-h-0 -mx-6 px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="heir-name">Name *</Label>
            <Input
              id="heir-name"
              value={heirFormData.name || ''}
              onChange={(e) => onFormChange('name', e.target.value)}
              placeholder="Full name"
              className={heirFormErrors.name ? 'border-destructive' : ''}
            />
            {heirFormErrors.name && (
              <p className="text-sm text-destructive">{heirFormErrors.name}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="heir-relationship">Relationship</Label>
            <Select
              value={heirFormData.relationship || ''}
              onValueChange={(value) => onFormChange('relationship', value)}
            >
              <SelectTrigger className={heirFormErrors.relationship ? 'border-destructive' : ''}>
                <SelectValue placeholder="Select relationship" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wife">Wife</SelectItem>
                <SelectItem value="husband">Husband</SelectItem>
                <SelectItem value="child">Child</SelectItem>
                <SelectItem value="spouse">Spouse</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
                <SelectItem value="sibling">Sibling</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            {heirFormErrors.relationship && (
              <p className="text-sm text-destructive">{heirFormErrors.relationship}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="heir-relationship-label">Relationship Label</Label>
            <Input
              id="heir-relationship-label"
              value={heirFormData.relationship_label || ''}
              onChange={(e) => onFormChange('relationship_label', e.target.value)}
              placeholder=""
              className={heirFormErrors.relationship_label ? 'border-destructive' : ''}
            />
            {heirFormErrors.relationship_label && (
              <p className="text-sm text-destructive">{heirFormErrors.relationship_label}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="heir-age">Age</Label>
            <Input
              id="heir-age"
              type="number"
              value={heirFormData.age || ''}
              onChange={(e) => onFormChange('age', e.target.value)}
              placeholder="Age in years"
              className={heirFormErrors.age ? 'border-destructive' : ''}
            />
            {heirFormErrors.age && (
              <p className="text-sm text-destructive">{heirFormErrors.age}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="heir-states">States</Label>
            <Input
              id="heir-states"
              value={heirFormData.states || ''}
              onChange={(e) => onFormChange('states', e.target.value)}
              placeholder="e.g., IN, MI"
              className={heirFormErrors.states ? 'border-destructive' : ''}
            />
            {heirFormErrors.states && (
              <p className="text-sm text-destructive">{heirFormErrors.states}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="heir-percentage">Ownership Percentage (%)</Label>
            <Input
              id="heir-percentage"
              type="number"
              step="0.01"
              value={heirFormData.percentage || ''}
              onChange={(e) => onFormChange('percentage', e.target.value)}
              placeholder="e.g., 33.33"
              className={heirFormErrors.percentage ? 'border-destructive' : ''}
            />
            {heirFormErrors.percentage && (
              <p className="text-sm text-destructive">{heirFormErrors.percentage}</p>
            )}
          </div>
          
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label>Phone Numbers (up to 10)</Label>
              {!showBulkPhoneImport && (heirFormData.phone_numbers || []).length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBulkPhoneImport(true)}
                  className="text-xs"
                >
                  <Upload className="mr-2 h-3 w-3" />
                  Bulk Import
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {showBulkPhoneImport && (
                <div className="space-y-2 p-3 border rounded-lg bg-muted/50">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Paste comma-separated phone numbers (e.g., 555-123-4567, (555) 987-6543, +1 555-111-2222)"
                      value={bulkPhoneInput}
                      onChange={(e) => setBulkPhoneInput(e.target.value)}
                      onBlur={handleBulkPhoneImport}
                      rows={2}
                      className="text-sm"
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleBulkPhoneImport}
                        disabled={!bulkPhoneInput.trim() || (heirFormData.phone_numbers || []).length >= 10}
                        className="shrink-0"
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowBulkPhoneImport(false)
                          setBulkPhoneInput('')
                        }}
                        className="shrink-0 h-8 w-8 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Paste comma-separated phone numbers and click import (or click outside the field to auto-import)
                  </p>
                </div>
              )}
              {(heirFormData.phone_numbers || []).map((pn: HeirPhoneNumber, index: number) => (
                <div key={`phone-${index}`} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-2">
                    <Input
                      type="tel"
                      value={formatPhoneNumber(pn.phone || '')}
                      onChange={(e) => {
                        const formatted = formatPhoneNumber(e.target.value)
                        const unformatted = unformatPhoneNumber(formatted)
                        const updated = [...(heirFormData.phone_numbers || [])]
                        updated[index] = { ...updated[index], phone: unformatted }
                        onFormChange('phone_numbers', updated)
                      }}
                      placeholder="(555) 123-4567"
                      maxLength={14}
                      className={heirFormErrors[`phone_numbers.${index}`] ? 'border-destructive' : ''}
                    />
                    {heirFormErrors[`phone_numbers.${index}`] && (
                      <p className="text-sm text-destructive">{heirFormErrors[`phone_numbers.${index}`]}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`phone-bad-${index}`}
                        checked={pn.is_bad || false}
                        onCheckedChange={(checked) => {
                          const updated = [...(heirFormData.phone_numbers || [])]
                          updated[index] = { ...updated[index], is_bad: checked as boolean }
                          onFormChange('phone_numbers', updated)
                        }}
                      />
                      <Label htmlFor={`phone-bad-${index}`} className="text-xs cursor-pointer text-muted-foreground">
                        Bad
                      </Label>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const updated = [...(heirFormData.phone_numbers || [])]
                        updated.splice(index, 1)
                        onFormChange('phone_numbers', updated)
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {(heirFormData.phone_numbers || []).length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const updated = [...(heirFormData.phone_numbers || []), { phone: '', is_bad: false }]
                    onFormChange('phone_numbers', updated)
                  }}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Phone Number
                </Button>
              )}
              {(heirFormData.phone_numbers || []).length === 0 && (
                <p className="text-sm text-muted-foreground">No phone numbers added. Click "Add Phone Number" to add one.</p>
              )}
            </div>
          </div>

          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label>Email Addresses (up to 10)</Label>
              {!showBulkEmailImport && (heirFormData.emails || []).length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBulkEmailImport(true)}
                  className="text-xs"
                >
                  <Upload className="mr-2 h-3 w-3" />
                  Bulk Import
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {showBulkEmailImport && (
                <div className="space-y-2 p-3 border rounded-lg bg-muted/50">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Paste comma-separated email addresses (e.g., email1@example.com, email2@example.com)"
                      value={bulkEmailInput}
                      onChange={(e) => setBulkEmailInput(e.target.value)}
                      onBlur={handleBulkEmailImport}
                      rows={2}
                      className="text-sm"
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleBulkEmailImport}
                        disabled={!bulkEmailInput.trim() || (heirFormData.emails || []).length >= 10}
                        className="shrink-0"
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowBulkEmailImport(false)
                          setBulkEmailInput('')
                        }}
                        className="shrink-0 h-8 w-8 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Paste comma-separated email addresses and click import (or click outside the field to auto-import)
                  </p>
                </div>
              )}
              {(heirFormData.emails || []).map((email: HeirEmail, index: number) => (
                <div key={`email-${index}`} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-2">
                    <Input
                      type="email"
                      value={email.email || ''}
                      onChange={(e) => {
                        const updated = [...(heirFormData.emails || [])]
                        updated[index] = { ...updated[index], email: e.target.value.trim().toLowerCase() }
                        onFormChange('emails', updated)
                      }}
                      placeholder="email@example.com"
                      className={heirFormErrors[`emails.${index}`] ? 'border-destructive' : ''}
                    />
                    {heirFormErrors[`emails.${index}`] && (
                      <p className="text-sm text-destructive">{heirFormErrors[`emails.${index}`]}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`email-bad-${index}`}
                        checked={email.is_bad || false}
                        onCheckedChange={(checked) => {
                          const updated = [...(heirFormData.emails || [])]
                          updated[index] = { ...updated[index], is_bad: checked as boolean }
                          onFormChange('emails', updated)
                        }}
                      />
                      <Label htmlFor={`email-bad-${index}`} className="text-xs cursor-pointer text-muted-foreground">
                        Bad
                      </Label>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const updated = [...(heirFormData.emails || [])]
                        updated.splice(index, 1)
                        onFormChange('emails', updated)
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {(heirFormData.emails || []).length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const updated = [...(heirFormData.emails || []), { email: '', is_bad: false }]
                    onFormChange('emails', updated)
                  }}
                  className="w-full"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Add Email Address
                </Button>
              )}
              {(heirFormData.emails || []).length === 0 && (
                <p className="text-sm text-muted-foreground">No email addresses added. Click "Add Email Address" to add one.</p>
              )}
            </div>
          </div>
          
          <div className="md:col-span-2 space-y-2">
            <Label>Address</Label>
            <div className="space-y-3">
              <Input
                id="heir-address-street"
                value={heirFormData.address_street || ''}
                onChange={(e) => onFormChange('address_street', e.target.value)}
                placeholder="Street Address"
                className={heirFormErrors.address ? 'border-destructive' : ''}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  id="heir-address-city"
                  value={heirFormData.address_city || ''}
                  onChange={(e) => onFormChange('address_city', e.target.value)}
                  placeholder="City"
                  className={heirFormErrors.address ? 'border-destructive' : ''}
                />
                <Select
                  value={heirFormData.address_state || undefined}
                  onValueChange={(value) => onFormChange('address_state', value)}
                >
                  <SelectTrigger className={heirFormErrors.address ? 'border-destructive' : ''}>
                    <SelectValue placeholder="State" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AL">Alabama</SelectItem>
                    <SelectItem value="AK">Alaska</SelectItem>
                    <SelectItem value="AZ">Arizona</SelectItem>
                    <SelectItem value="AR">Arkansas</SelectItem>
                    <SelectItem value="CA">California</SelectItem>
                    <SelectItem value="CO">Colorado</SelectItem>
                    <SelectItem value="CT">Connecticut</SelectItem>
                    <SelectItem value="DE">Delaware</SelectItem>
                    <SelectItem value="FL">Florida</SelectItem>
                    <SelectItem value="GA">Georgia</SelectItem>
                    <SelectItem value="HI">Hawaii</SelectItem>
                    <SelectItem value="ID">Idaho</SelectItem>
                    <SelectItem value="IL">Illinois</SelectItem>
                    <SelectItem value="IN">Indiana</SelectItem>
                    <SelectItem value="IA">Iowa</SelectItem>
                    <SelectItem value="KS">Kansas</SelectItem>
                    <SelectItem value="KY">Kentucky</SelectItem>
                    <SelectItem value="LA">Louisiana</SelectItem>
                    <SelectItem value="ME">Maine</SelectItem>
                    <SelectItem value="MD">Maryland</SelectItem>
                    <SelectItem value="MA">Massachusetts</SelectItem>
                    <SelectItem value="MI">Michigan</SelectItem>
                    <SelectItem value="MN">Minnesota</SelectItem>
                    <SelectItem value="MS">Mississippi</SelectItem>
                    <SelectItem value="MO">Missouri</SelectItem>
                    <SelectItem value="MT">Montana</SelectItem>
                    <SelectItem value="NE">Nebraska</SelectItem>
                    <SelectItem value="NV">Nevada</SelectItem>
                    <SelectItem value="NH">New Hampshire</SelectItem>
                    <SelectItem value="NJ">New Jersey</SelectItem>
                    <SelectItem value="NM">New Mexico</SelectItem>
                    <SelectItem value="NY">New York</SelectItem>
                    <SelectItem value="NC">North Carolina</SelectItem>
                    <SelectItem value="ND">North Dakota</SelectItem>
                    <SelectItem value="OH">Ohio</SelectItem>
                    <SelectItem value="OK">Oklahoma</SelectItem>
                    <SelectItem value="OR">Oregon</SelectItem>
                    <SelectItem value="PA">Pennsylvania</SelectItem>
                    <SelectItem value="RI">Rhode Island</SelectItem>
                    <SelectItem value="SC">South Carolina</SelectItem>
                    <SelectItem value="SD">South Dakota</SelectItem>
                    <SelectItem value="TN">Tennessee</SelectItem>
                    <SelectItem value="TX">Texas</SelectItem>
                    <SelectItem value="UT">Utah</SelectItem>
                    <SelectItem value="VT">Vermont</SelectItem>
                    <SelectItem value="VA">Virginia</SelectItem>
                    <SelectItem value="WA">Washington</SelectItem>
                    <SelectItem value="WV">West Virginia</SelectItem>
                    <SelectItem value="WI">Wisconsin</SelectItem>
                    <SelectItem value="WY">Wyoming</SelectItem>
                    <SelectItem value="DC">District of Columbia</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  id="heir-address-zip"
                  value={heirFormData.address_zip || ''}
                  onChange={(e) => onFormChange('address_zip', e.target.value)}
                  placeholder="Zip Code"
                  className={heirFormErrors.address ? 'border-destructive' : ''}
                />
              </div>
            </div>
            {heirFormErrors.address && (
              <p className="text-sm text-destructive">{heirFormErrors.address}</p>
            )}
          </div>
          
          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="heir-notes">Notes</Label>
            <Textarea
              id="heir-notes"
              value={heirFormData.notes || ''}
              onChange={(e) => onFormChange('notes', e.target.value)}
              placeholder="Additional notes about this heir"
              rows={3}
              className={heirFormErrors.notes ? 'border-destructive' : ''}
            />
            {heirFormErrors.notes && (
              <p className="text-sm text-destructive">{heirFormErrors.notes}</p>
            )}
          </div>
          
          <div className="md:col-span-2 flex items-center space-x-2">
            <Checkbox
              id="heir-deceased"
              checked={heirFormData.is_deceased || false}
              onCheckedChange={(checked) => onFormChange('is_deceased', checked)}
            />
            <Label htmlFor="heir-deceased" className="cursor-pointer">
              Mark as Deceased
            </Label>
          </div>
        </div>
        </div>
        
        <DialogFooter className="flex justify-between sm:justify-between border-t pt-4">
          <div>
            {editingHeir && (
              <Button
                variant="destructive"
                onClick={onDelete}
                disabled={deletingHeir}
                className="cursor-pointer"
              >
                {deletingHeir ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Heir
                  </>
                )}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={onSave}
              disabled={savingHeir || !heirFormData.name}
              className="cursor-pointer"
            >
              {savingHeir ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {editingHeir ? 'Save Changes' : 'Add Heir'}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

