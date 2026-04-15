import React from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface AdditionalInformationProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onFieldChange: (name: string, value: string | null) => void
  onFieldChangeImmediate?: (name: string, value: string | null) => Promise<void>
  formatDate: (dateString: string | null | undefined) => string
  dense?: boolean
}

function getOccupancyLabel(v: string | null | undefined): string {
  const labels: Record<string, string> = { vacant: 'Vacant', occupied: 'Occupied', unknown: 'Unknown' }
  return labels[v || ''] || 'Not Set'
}

function getOccupancyColor(v: string | null | undefined): string {
  const colors: Record<string, string> = {
    vacant: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200',
    occupied: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-200',
    unknown: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200',
  }
  return colors[v || ''] || 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200'
}

function getMlsLabel(v: string | null | undefined): string {
  const labels: Record<string, string> = { y: 'Yes', n: 'No' }
  return labels[v || ''] || 'Not Set'
}

function getMlsColor(v: string | null | undefined): string {
  const colors: Record<string, string> = {
    y: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200',
    n: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-200',
  }
  return colors[v || ''] || 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200'
}


export function AdditionalInformation({ property, formData, editing, onInputChange, onFieldChange, onFieldChangeImmediate, formatDate, dense = false }: AdditionalInformationProps) {
  const handleDropdownChange = (name: string, value: string | null) => {
    onFieldChange(name, value)
    if (!editing && onFieldChangeImmediate) {
      onFieldChangeImmediate(name, value)
    }
  }
  return (
    <div className={dense ? 'border rounded-lg p-3 relative' : 'border rounded-lg p-4 sm:p-6 relative'}>
      <h2 className={dense ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : 'absolute -top-3 left-4 bg-background px-2 text-lg sm:text-xl font-semibold'}>Additional Information</h2>
      <div className={dense ? 'space-y-3 pt-2' : 'space-y-4 pt-2'}>
        <div className={dense ? 'flex flex-wrap gap-3' : 'flex flex-wrap gap-4'}>
          <div className="flex items-center gap-1.5">
            <Label className={dense ? 'text-xs whitespace-nowrap' : 'text-sm whitespace-nowrap'}>Occupancy:</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="cursor-pointer">
                  <Badge className={cn(getOccupancyColor(property.occupancy_status), "hover:opacity-80 transition-opacity whitespace-nowrap")}>
                    {getOccupancyLabel(property.occupancy_status)}
                  </Badge>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40">
                <DropdownMenuLabel>Occupancy</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDropdownChange('occupancy_status', null)} className="cursor-pointer">Not Set</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDropdownChange('occupancy_status', 'vacant')} className="cursor-pointer">Vacant</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDropdownChange('occupancy_status', 'occupied')} className="cursor-pointer">Occupied</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDropdownChange('occupancy_status', 'unknown')} className="cursor-pointer">Unknown</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex items-center gap-1.5">
            <Label className={dense ? 'text-xs whitespace-nowrap' : 'text-sm whitespace-nowrap'}>MLS:</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="cursor-pointer">
                  <Badge className={cn(getMlsColor(property.active_or_recent_mls_listing), "hover:opacity-80 transition-opacity")}>
                    {getMlsLabel(property.active_or_recent_mls_listing)}
                  </Badge>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40">
                <DropdownMenuLabel>MLS Listing</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDropdownChange('active_or_recent_mls_listing', null)} className="cursor-pointer">Not Set</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDropdownChange('active_or_recent_mls_listing', 'y')} className="cursor-pointer">Yes</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDropdownChange('active_or_recent_mls_listing', 'n')} className="cursor-pointer">No</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div>
          <Label className={dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Auction Dates</Label>
          <div className={dense ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-4'}>
            <div>
              <Label className="text-xs">Pre-Data</Label>
              {editing ? (
                <Input name="auction_date_attom" type="date" value={formData.auction_date_attom || ''} onChange={onInputChange} className={dense ? 'mt-0.5 h-8 text-sm px-2' : 'mt-1 px-2'} />
              ) : (
                <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_attom)}</div>
              )}
            </div>
            <div>
              <Label className="text-xs">Court Records</Label>
              {editing ? (
                <Input name="auction_date_doxpop" type="date" value={formData.auction_date_doxpop || ''} onChange={onInputChange} className={dense ? 'mt-0.5 h-8 text-sm px-2' : 'mt-1 px-2'} />
              ) : (
                <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_doxpop)}</div>
              )}
            </div>
            <div>
              <Label className="text-xs">RE API</Label>
              {editing ? (
                <Input name="auction_date_re_api" type="date" value={formData.auction_date_re_api || ''} onChange={onInputChange} className={dense ? 'mt-0.5 h-8 text-sm px-2' : 'mt-1 px-2'} />
              ) : (
                <div className={dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_re_api)}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

