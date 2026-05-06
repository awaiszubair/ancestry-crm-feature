import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ExternalLink, Copy, Check } from 'lucide-react'

interface BasicInformationProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onFieldChange?: (name: string, value: string | null) => void
  states?: Array<{ code: string; name: string }>
  compact?: boolean
  dense?: boolean
}

function ownerDisplay(property: any): string {
  const attom = property?.property_owner_name_attom
  const reApi = property?.property_owner_name_re_api
  if (attom && reApi && attom !== reApi) return `${attom} / ${reApi}`
  return attom || reApi || 'N/A'
}

function addressDisplay(property: any): string {
  const street = property?.property_address || 'N/A'
  const city = property?.property_address_city
  const state = property?.property_address_state
  const zip = property?.property_address_zip
  const stateZip = [state, zip].filter(Boolean).join(' ')
  const parts = [street]
  if (city || stateZip) parts.push([city, stateZip].filter(Boolean).join(', '))
  return parts.join(', ')
}

export function BasicInformation({ property, formData, editing, onInputChange, onFieldChange, states = [], compact = false, dense = false }: BasicInformationProps) {
  const [copiedCause, setCopiedCause] = useState(false)

  const handleCopyCause = async () => {
    const value = property?.case_cause_number
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedCause(true)
      setTimeout(() => setCopiedCause(false), 1500)
    } catch {
      // Clipboard API unavailable
    }
  }

  if (compact && !editing) {
    return (
      <div className="border rounded-lg p-4 relative">
        <h2 className="absolute -top-3 left-4 bg-background px-2 text-sm font-semibold">Owner/Address</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-2">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Property Address:</p>
            <p className="text-xs font-medium">{addressDisplay(property)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Owner Name:</p>
            <p className="text-xs font-medium">{ownerDisplay(property)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Case/Cause Number:</p>
            <div className="flex items-center gap-1">
              <p className="text-xs font-medium">{property?.case_cause_number || '–'}</p>
              {property?.case_cause_number && (
                <button
                  type="button"
                  className="inline-flex items-center justify-center h-4 w-4 rounded hover:bg-muted transition-colors"
                  onClick={handleCopyCause}
                >
                  {copiedCause ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
                </button>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Status:</p>
            <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
              {property?.status_display ?? (property?.status ? String(property.status).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'New')}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={dense ? 'border rounded-lg p-3 relative' : 'border rounded-lg p-4 sm:p-6 relative'}>
      <h2 className={dense ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : 'absolute -top-3 left-4 bg-background px-2 text-lg sm:text-xl font-semibold'}>Owner/Address</h2>
      <div className={dense ? 'space-y-3 pt-1.5' : 'space-y-4 pt-2'}>
        <div>
          <Label className={dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Owner Name</Label>
          <div className={dense ? 'space-y-2' : 'space-y-3'}>
            <div>
              <Label className="text-xs">Data</Label>
              {editing ? (
                <Input
                  name="property_owner_name_attom"
                  value={formData.property_owner_name_attom || ''}
                  onChange={onInputChange}
                  className={dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'}
                />
              ) : (
                <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{property.property_owner_name_attom || 'N/A'}</div>
              )}
            </div>
            {(editing || property.property_owner_name_re_api) && (
            <div>
              <Label className="text-xs">RE API</Label>
              {editing ? (
                <Input
                  name="property_owner_name_re_api"
                  value={formData.property_owner_name_re_api || ''}
                  onChange={onInputChange}
                  className={dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'}
                />
              ) : (
                <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{property.property_owner_name_re_api}</div>
              )}
            </div>
            )}
          </div>
        </div>
        <div className={dense ? 'grid grid-cols-2 gap-3 mt-1' : 'grid grid-cols-2 gap-4 mt-2'}>
          <div className="flex flex-col">
            <Label className={dense ? 'text-xs' : ''}>Deceased Status</Label>
            <div className={dense ? 'mt-1' : 'mt-1.5'}>
              {editing ? (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_deceased"
                    checked={!!formData.is_deceased}
                    onCheckedChange={(checked) => onFieldChange?.('is_deceased', checked ? 'true' : 'false')}
                  />
                  <Label htmlFor="is_deceased" className="text-sm cursor-pointer font-normal">Yes</Label>
                </div>
              ) : (
                <Badge className={cn(
                  property.is_deceased 
                    ? 'bg-red-100 text-red-800 border-red-200' 
                    : 'bg-slate-100 text-slate-800 border-slate-200',
                  "text-[10px] px-2 py-0.5"
                )}>
                  {property.is_deceased ? 'Deceased' : 'Alive'}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className={dense ? 'grid grid-cols-[3fr_1fr] gap-3 items-start' : 'grid grid-cols-[3fr_1fr] gap-4 items-start'}>
          <div>
            <Label className={dense ? 'text-xs' : ''}>Property Address</Label>
            {editing ? (
              <div className={dense ? 'space-y-1.5 mt-0.5' : 'space-y-2 mt-1'}>
                <Input
                  name="property_address"
                  value={formData.property_address || ''}
                  onChange={onInputChange}
                  placeholder="Street Address"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    name="property_address_city"
                    value={formData.property_address_city || ''}
                    onChange={onInputChange}
                    placeholder="City"
                  />
                  <Select
                    value={(formData.property_address_state || '').toUpperCase() || '__blank__'}
                    onValueChange={(v) => onFieldChange?.('property_address_state', v === '__blank__' ? null : v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="State" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__blank__">—</SelectItem>
                      {states.map((s) => (
                        <SelectItem key={s.code} value={s.code}>{s.code} - {s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    name="property_address_zip"
                    value={formData.property_address_zip || ''}
                    onChange={onInputChange}
                    placeholder="Zip Code"
                  />
                </div>
              </div>
            ) : (
              <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>
                {(() => {
                  const parts = [property.property_address, property.property_address_city, [property.property_address_state, property.property_address_zip].filter(Boolean).join(' ')].filter(Boolean)
                  const fullAddress = parts.join(', ')
                  if (!fullAddress) return 'N/A'
                  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(fullAddress)}`
                  return (
                    <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                      {fullAddress}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )
                })()}
              </div>
            )}
          </div>
          <div>
            <Label className={dense ? 'text-xs' : ''}>County</Label>
            {editing ? (
              <Input
                name="county"
                value={formData.county || ''}
                onChange={onInputChange}
                className={dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'}
                placeholder="County"
              />
            ) : (
              <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{property.county || '—'}</div>
            )}
          </div>
        </div>
        <div className={dense ? 'grid grid-cols-[3fr_1fr] gap-3' : 'grid grid-cols-[3fr_1fr] gap-4'}>
          <div>
            <Label className={dense ? 'text-xs' : ''}>Case/Cause Number</Label>
            {editing ? (
              <Input
                name="case_cause_number"
                value={formData.case_cause_number || ''}
                onChange={onInputChange}
                className={dense ? 'mt-0.5 h-8 text-sm' : ''}
              />
            ) : (
              <div className={dense ? 'mt-0.5 text-xs flex items-center gap-1' : 'mt-1 text-sm flex items-center gap-1'}>
                {property.case_cause_number || 'N/A'}
                {property.case_cause_number && (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center h-5 w-5 rounded hover:bg-muted transition-colors"
                    onClick={handleCopyCause}
                  >
                    {copiedCause ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                  </button>
                )}
              </div>
            )}
          </div>
          <div>
            <Label className={dense ? 'text-xs' : ''}>Lender</Label>
            {editing ? (
              <Input
                name="lender"
                value={formData.lender || ''}
                onChange={onInputChange}
                className={dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'}
                placeholder="Lender name"
              />
            ) : (
              <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{property.lender || '—'}</div>
            )}
          </div>
        </div>
        <div>
          <Label className={dense ? 'text-xs' : ''}>Obituary Link</Label>
          {editing ? (
            <Input
              name="obituary_link"
              type="url"
              value={formData.obituary_link || ''}
              onChange={onInputChange}
              className={dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'}
            />
          ) : (
            <div className={dense ? 'mt-0.5 text-sm' : 'mt-1'}>
              {property.obituary_link ? (
                <a href={property.obituary_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-sm block truncate">
                  {(() => { try { return new URL(property.obituary_link).hostname.replace(/^www\./, '') } catch { return property.obituary_link } })()}
                </a>
              ) : (
                <span className="text-sm text-muted-foreground">N/A</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

