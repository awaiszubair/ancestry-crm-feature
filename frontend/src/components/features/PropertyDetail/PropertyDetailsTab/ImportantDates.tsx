import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ImportantDatesProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  formatDate: (dateString: string | null | undefined) => string
  compact?: boolean
  dense?: boolean
}

export function ImportantDates({ property, formData, editing, onInputChange, formatDate, compact = false, dense = false }: ImportantDatesProps) {
  return (
    <div className={compact ? 'border rounded-lg p-3 relative' : dense ? 'border rounded-lg p-3 relative' : 'border rounded-lg p-4 sm:p-6 relative'}>
      <h2 className={compact ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : dense ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : 'absolute -top-3 left-4 bg-background px-2 text-lg sm:text-xl font-semibold'}>Auction Dates</h2>
      <div className={compact || dense ? 'grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2' : 'grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2'}>
        <div>
          <Label className={compact || dense ? 'text-xs' : ''}>Pre-Data</Label>
          {editing ? (
            <Input name="auction_date_attom" type="date" value={formData.auction_date_attom || ''} onChange={onInputChange} className={compact || dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'} />
          ) : (
            <div className={compact || dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_attom)}</div>
          )}
        </div>
        <div>
          <Label className={compact || dense ? 'text-xs' : ''}>Court Records</Label>
          {editing ? (
            <Input name="auction_date_doxpop" type="date" value={formData.auction_date_doxpop || ''} onChange={onInputChange} className={compact || dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'} />
          ) : (
            <div className={compact || dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_doxpop)}</div>
          )}
        </div>
        <div>
          <Label className={compact || dense ? 'text-xs' : ''}>RE API</Label>
          {editing ? (
            <Input name="auction_date_re_api" type="date" value={formData.auction_date_re_api || ''} onChange={onInputChange} className={compact || dense ? 'mt-0.5 h-8 text-sm' : 'mt-1'} />
          ) : (
            <div className={compact || dense ? 'mt-0.5 text-xs' : 'mt-1 text-sm'}>{formatDate(property.auction_date_re_api)}</div>
          )}
        </div>
      </div>
    </div>
  )
}

