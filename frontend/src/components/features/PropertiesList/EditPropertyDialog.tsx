import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC',
] as const

interface EditPropertyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingProperty: any
  formData: any
  formErrors: Record<string, string>
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
}

export function EditPropertyDialog({
  open,
  onOpenChange,
  editingProperty,
  formData,
  formErrors,
  onInputChange,
  onSubmit,
  onCancel
}: EditPropertyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingProperty ? 'Edit Property' : 'Add New Property'}</DialogTitle>
          <DialogDescription>
            {editingProperty ? 'Update property information' : 'Enter property details below'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="auction_date_attom">Auction Date (Data)</Label>
              <Input
                id="auction_date_attom"
                name="auction_date_attom"
                type="date"
                value={formData.auction_date_attom || ''}
                onChange={onInputChange}
                className={formErrors.auction_date_attom ? 'border-destructive' : ''}
              />
              {formErrors.auction_date_attom && (
                <p className="text-sm text-destructive">{formErrors.auction_date_attom}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="property_owner_name_attom">Owner Name (Data)</Label>
              <Input
                id="property_owner_name_attom"
                name="property_owner_name_attom"
                value={formData.property_owner_name_attom || ''}
                onChange={onInputChange}
                className={formErrors.property_owner_name_attom ? 'border-destructive' : ''}
              />
              {formErrors.property_owner_name_attom && (
                <p className="text-sm text-destructive">{formErrors.property_owner_name_attom}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="property_address">Property Address</Label>
              <Input
                id="property_address"
                name="property_address"
                value={formData.property_address || ''}
                onChange={onInputChange}
                className={formErrors.property_address ? 'border-destructive' : ''}
              />
              {formErrors.property_address && (
                <p className="text-sm text-destructive">{formErrors.property_address}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="property_address_city">City</Label>
              <Input
                id="property_address_city"
                name="property_address_city"
                value={formData.property_address_city || ''}
                onChange={onInputChange}
                className={formErrors.property_address_city ? 'border-destructive' : ''}
              />
              {formErrors.property_address_city && (
                <p className="text-sm text-destructive">{formErrors.property_address_city}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="property_address_state">State</Label>
              <Select
                value={formData.property_address_state || ''}
                onValueChange={(value) => {
                  const syntheticEvent = {
                    target: { name: 'property_address_state', value, type: 'text' },
                  } as React.ChangeEvent<HTMLInputElement>
                  onInputChange(syntheticEvent)
                }}
              >
                <SelectTrigger className={formErrors.property_address_state ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {US_STATES.map((state) => (
                    <SelectItem key={state} value={state}>{state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.property_address_state && (
                <p className="text-sm text-destructive">{formErrors.property_address_state}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="case_cause_number">Case/Cause Number</Label>
              <Input
                id="case_cause_number"
                name="case_cause_number"
                value={formData.case_cause_number || ''}
                onChange={onInputChange}
                className={formErrors.case_cause_number ? 'border-destructive' : ''}
              />
              {formErrors.case_cause_number && (
                <p className="text-sm text-destructive">{formErrors.case_cause_number}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="value_attom">Value (Data)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="value_attom"
                  name="value_attom"
                  type="text"
                  inputMode="decimal"
                  value={formData.value_attom || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className={`pl-7 ${formErrors.value_attom ? 'border-destructive' : ''}`}
                />
              </div>
              {formErrors.value_attom && (
                <p className="text-sm text-destructive">{formErrors.value_attom}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="value_re_api">Value (RE API)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="value_re_api"
                  name="value_re_api"
                  type="text"
                  inputMode="decimal"
                  value={formData.value_re_api || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className={`pl-7 ${formErrors.value_re_api ? 'border-destructive' : ''}`}
                />
              </div>
              {formErrors.value_re_api && (
                <p className="text-sm text-destructive">{formErrors.value_re_api}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="judgment_attom">Judgment (Data)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="judgment_attom"
                  name="judgment_attom"
                  type="text"
                  inputMode="decimal"
                  value={formData.judgment_attom || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className={`pl-7 ${formErrors.judgment_attom ? 'border-destructive' : ''}`}
                />
              </div>
              {formErrors.judgment_attom && (
                <p className="text-sm text-destructive">{formErrors.judgment_attom}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="estimated_equity_attom">Estimated Equity (Data)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="estimated_equity_attom"
                  name="estimated_equity_attom"
                  type="text"
                  inputMode="decimal"
                  value={formData.estimated_equity_attom || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className={`pl-7 ${formErrors.estimated_equity_attom ? 'border-destructive' : ''}`}
                />
              </div>
              {formErrors.estimated_equity_attom && (
                <p className="text-sm text-destructive">{formErrors.estimated_equity_attom}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="estimated_equity_re_api">Estimated Equity (RE API)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="estimated_equity_re_api"
                  name="estimated_equity_re_api"
                  type="text"
                  inputMode="decimal"
                  value={formData.estimated_equity_re_api || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className={`pl-7 ${formErrors.estimated_equity_re_api ? 'border-destructive' : ''}`}
                />
              </div>
              {formErrors.estimated_equity_re_api && (
                <p className="text-sm text-destructive">{formErrors.estimated_equity_re_api}</p>
              )}
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="obituary_link">Obituary Link</Label>
              <Input
                id="obituary_link"
                name="obituary_link"
                type="url"
                value={formData.obituary_link || ''}
                onChange={onInputChange}
                className={formErrors.obituary_link ? 'border-destructive' : ''}
              />
              {formErrors.obituary_link && (
                <p className="text-sm text-destructive">{formErrors.obituary_link}</p>
              )}
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                value={formData.notes || ''}
                onChange={onInputChange}
                rows={3}
                className={formErrors.notes ? 'border-destructive' : ''}
              />
              {formErrors.notes && (
                <p className="text-sm text-destructive">{formErrors.notes}</p>
              )}
            </div>
          </div>
          {formErrors._general && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{formErrors._general}</p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

