import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface FinancialInformationProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  formatCurrency: (value: number | null | undefined) => string
  formatDate: (dateString: string | null | undefined) => string
  compact?: boolean
  dense?: boolean
}

export function FinancialInformation({ property, formData, editing, onInputChange, formatCurrency, formatDate, compact = false, dense = false }: FinancialInformationProps) {
  const src = editing ? formData : property
  const toNum = (v: any) => parseFloat(String(v ?? '').replace(/,/g, '')) || 0
  const valueData = toNum(src.value_attom)
  const judgmentData = toNum(src.judgment_attom)
  const otherLiens = toNum(src.estimated_other_liens)
  const calculatedEquity = valueData - judgmentData - otherLiens

  return (
    <div className={compact ? 'border rounded-lg p-3 relative' : dense ? 'border rounded-lg p-3 relative' : 'border rounded-lg p-4 sm:p-6 relative'}>
      <h2 className={compact ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : dense ? 'absolute -top-3 left-3 bg-background px-2 text-sm font-semibold' : 'absolute -top-3 left-4 bg-background px-2 text-lg sm:text-xl font-semibold'}>Value</h2>
      <div className={compact || dense ? 'space-y-3 pt-2' : 'space-y-4 pt-2'}>
        <div>
          <Label className={compact || dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Value</Label>
          <div className={compact || dense ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
            <div>
              <Label className="text-xs">Data</Label>
              {editing ? (
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    name="value_attom"
                    type="text"
                    inputMode="decimal"
                    value={formData.value_attom || ''}
                    onChange={onInputChange}
                    placeholder=""
                    className="pl-7"
                  />
                </div>
              ) : (
                <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatCurrency(property.value_attom)}</div>
              )}
            </div>
            <div>
              <Label className="text-xs">RE API</Label>
              {editing ? (
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    name="value_re_api"
                    type="text"
                    inputMode="decimal"
                    value={formData.value_re_api || ''}
                    onChange={onInputChange}
                    placeholder=""
                    className="pl-7"
                  />
                </div>
              ) : (
                <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatCurrency(property.value_re_api)}</div>
              )}
            </div>
          </div>
        </div>
        <div>
          <Label className={compact || dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Judgment</Label>
          <div className={compact || dense ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-4'}>
            <div>
              <Label className="text-xs">Data</Label>
              {editing ? (
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    name="judgment_attom"
                    type="text"
                    inputMode="decimal"
                    value={formData.judgment_attom || ''}
                    onChange={onInputChange}
                    placeholder=""
                    className="pl-7"
                  />
                </div>
              ) : (
                <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatCurrency(property.judgment_attom)}</div>
              )}
            </div>
            <div>
              <Label className="text-xs">RE API</Label>
              {editing ? (
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    name="judgment_re_api"
                    type="text"
                    inputMode="decimal"
                    value={formData.judgment_re_api || ''}
                    onChange={onInputChange}
                    placeholder=""
                    className="pl-7"
                  />
                </div>
              ) : (
                <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatCurrency(property.judgment_re_api)}</div>
              )}
            </div>
            <div>
              <Label className="text-xs">Date (RE API)</Label>
              {editing ? (
                <Input
                  name="judgment_date_re_api"
                  type="date"
                  value={formData.judgment_date_re_api || ''}
                  onChange={onInputChange}
                  className="mt-1 px-2"
                />
              ) : (
                <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatDate(property.judgment_date_re_api)}</div>
              )}
            </div>
          </div>
        </div>
        <div className={compact || dense ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-4'}>
          <div>
            <Label className={compact || dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Other Liens</Label>
            {editing ? (
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  name="estimated_other_liens"
                  type="text"
                  inputMode="decimal"
                  value={formData.estimated_other_liens || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className="pl-7"
                />
              </div>
            ) : (
              <div className={compact ? 'mt-1 text-xs font-medium' : dense ? 'mt-0.5 text-xs font-medium' : 'mt-1 text-sm font-medium'}>{formatCurrency(property.estimated_other_liens)}</div>
            )}
          </div>
          <div>
            <Label className={compact || dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'}>Estimated Equity (Data)</Label>
            <div className={compact ? 'mt-1 text-xs font-medium text-primary' : dense ? 'mt-0.5 text-xs font-medium text-primary' : 'mt-1 text-sm font-medium text-primary'}>{formatCurrency(calculatedEquity)}</div>
          </div>
          <div>
            <Label className={compact || dense ? 'text-xs font-medium text-muted-foreground mb-1.5 block' : 'text-sm font-medium text-muted-foreground mb-2 block'} title="Estimated Equity (RE API)">EE (RE API)</Label>
            {editing ? (
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  name="estimated_equity_re_api"
                  type="text"
                  inputMode="decimal"
                  value={formData.estimated_equity_re_api || ''}
                  onChange={onInputChange}
                  placeholder=""
                  className="pl-7"
                />
              </div>
            ) : (
              <div className={compact ? 'mt-1 text-xs font-medium text-primary' : dense ? 'mt-0.5 text-xs font-medium text-primary' : 'mt-1 text-sm font-medium text-primary'}>{formatCurrency(property.estimated_equity_re_api)}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

