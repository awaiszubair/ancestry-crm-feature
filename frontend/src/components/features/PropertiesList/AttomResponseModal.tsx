import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, XCircle, FileCode } from 'lucide-react'
import { JsonResponseInspector } from '@/components/features/JsonResponseInspector/JsonResponseInspector'

interface AttomResponseModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  response: {
    success: boolean
    raw_response?: any
    extracted_metrics?: Array<{
      auction_date_attom?: string
      property_owner_name_attom?: string
      property_address?: string
      value_attom?: number
      judgment_attom?: number
      estimated_equity_attom?: number
      case_cause_number?: string
      raw_property_data?: any
    }>
    total_properties?: number
    error?: string
  } | null
}

// Fields to highlight
const HIGHLIGHTED_FIELDS = [
  'auction_date_attom',
  'property_owner_name_attom',
  'property_address',
  'value_attom',
  'judgment_attom',
  'estimated_equity_attom',
  'case_cause_number',
]

const FIELD_LABELS: Record<string, string> = {
  auction_date_attom: 'Auction Date',
  property_owner_name_attom: 'Property Owner Name',
  property_address: 'Property Address',
  value_attom: 'Value',
  judgment_attom: 'Judgment',
  estimated_equity_attom: 'Estimated Equity',
  case_cause_number: 'Case/Cause Number',
}

export function AttomResponseModal({
  open,
  onOpenChange,
  response
}: AttomResponseModalProps) {
  const [showInspector, setShowInspector] = useState(false)
  
  if (!response) return null

  const formatValue = (key: string, value: any): string => {
    if (value === null || value === undefined) return 'N/A'
    
    if (key === 'value_attom' || key === 'judgment_attom' || key === 'estimated_equity_attom') {
      return typeof value === 'number' ? `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : String(value)
    }
    
    return String(value)
  }

  const isHighlighted = (key: string): boolean => {
    return HIGHLIGHTED_FIELDS.includes(key)
  }

  const isKeyHighlighted = (key: string): boolean => {
    const normalizedKey = key.toLowerCase().replace(/[_-]/g, '')
    return HIGHLIGHTED_FIELDS.some(field => {
      const normalizedField = field.toLowerCase().replace(/[_-]/g, '')
      return normalizedKey.includes(normalizedField) || normalizedField.includes(normalizedKey) ||
        // Also check for common variations
        (normalizedKey.includes('auction') && normalizedKey.includes('date')) ||
        (normalizedKey.includes('owner') && normalizedKey.includes('name')) ||
        (normalizedKey.includes('property') && normalizedKey.includes('address')) ||
        (normalizedKey.includes('value')) ||
        (normalizedKey.includes('judgment')) ||
        (normalizedKey.includes('equity')) ||
        (normalizedKey.includes('case') && (normalizedKey.includes('number') || normalizedKey.includes('cause')))
    })
  }

  const renderJsonValue = (obj: any, depth: number = 0, path: string = ''): React.ReactNode => {
    if (obj === null || obj === undefined) {
      return <span className="text-muted-foreground">null</span>
    }

    if (typeof obj === 'string') {
      return <span className="text-orange-600 dark:text-orange-400">"{obj}"</span>
    }

    if (typeof obj === 'number') {
      return <span className="text-blue-600 dark:text-blue-400">{obj}</span>
    }

    if (typeof obj === 'boolean') {
      return <span className="text-purple-600 dark:text-purple-400">{String(obj)}</span>
    }

    if (Array.isArray(obj)) {
      return (
        <div className="ml-4">
          <span className="text-muted-foreground">[</span>
          {obj.map((item, index) => (
            <div key={index} className="ml-4">
              {renderJsonValue(item, depth + 1, `${path}[${index}]`)}
              {index < obj.length - 1 && <span className="text-muted-foreground">,</span>}
            </div>
          ))}
          <span className="text-muted-foreground">]</span>
        </div>
      )
    }

    if (typeof obj === 'object') {
      return (
        <div className="ml-4">
          <span className="text-muted-foreground">{'{'}</span>
          {Object.entries(obj).map(([key, value], index, arr) => {
            const currentPath = path ? `${path}.${key}` : key
            const isHighlightedKey = isKeyHighlighted(key)
            
            return (
              <div key={key} className={`ml-4 ${isHighlightedKey ? 'bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 rounded -mx-2' : ''}`}>
                <span className={isHighlightedKey ? 'font-bold text-yellow-700 dark:text-yellow-300' : 'text-green-600 dark:text-green-400'}>
                  "{key}"
                </span>
                <span className="text-muted-foreground">: </span>
                <span className={isHighlightedKey ? 'font-semibold' : ''}>
                  {renderJsonValue(value, depth + 1, currentPath)}
                </span>
                {index < arr.length - 1 && <span className="text-muted-foreground">,</span>}
              </div>
            )
          })}
          <span className="text-muted-foreground">{'}'}</span>
        </div>
      )
    }

    return <span>{String(obj)}</span>
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {response.success ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                Pre-Data API Response
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-destructive" />
                Pre-Data API Error
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {response.success
              ? `Found ${response.total_properties || 0} properties with extracted metrics`
              : 'An error occurred while fetching from Pre-Data API'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-4">
          {response.success ? (
            <div className="space-y-6">
              {/* Extracted Metrics Summary */}
              {response.extracted_metrics && response.extracted_metrics.length > 0 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-3 text-lg">Extracted Metrics</h3>
                    <div className="space-y-3">
                      {response.extracted_metrics.map((metrics, index) => (
                        <div key={index} className="border rounded-lg p-4 bg-muted/50">
                          <div className="grid grid-cols-2 gap-3">
                            {HIGHLIGHTED_FIELDS.map((field) => {
                              const value = metrics[field as keyof typeof metrics]
                              if (value === undefined || value === null) return null
                              
                              return (
                                <div key={field} className="space-y-1">
                                  <div className="text-xs font-medium text-muted-foreground">
                                    {FIELD_LABELS[field] || field}
                                  </div>
                                  <div className="font-semibold text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950 px-2 py-1 rounded">
                                    {formatValue(field, value)}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Raw Response */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">Raw API Response</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {response.total_properties || 0} properties
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowInspector(true)}
                      title="View Interactive Data"
                    >
                      <FileCode className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg p-4 bg-slate-50 dark:bg-slate-900 font-mono text-sm overflow-x-auto">
                  <pre className="whitespace-pre-wrap">
                    {renderJsonValue(response.raw_response)}
                  </pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 border border-destructive rounded-lg bg-destructive/10">
                <div className="font-semibold text-destructive mb-2">Error</div>
                <div className="text-sm">{response.error || 'Unknown error occurred'}</div>
              </div>
              {response.raw_response && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">Raw Error Response</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowInspector(true)}
                      title="View Interactive Data"
                    >
                      <FileCode className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="border rounded-lg p-4 bg-slate-50 dark:bg-slate-900 font-mono text-sm overflow-x-auto">
                    <pre className="whitespace-pre-wrap">
                      {JSON.stringify(response.raw_response, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
      
      {/* JSON Inspector Dialog */}
      {response.raw_response && (
        <JsonResponseInspector
          data={response.raw_response}
          open={showInspector}
          onOpenChange={setShowInspector}
          title="Raw API Response - Interactive View"
        />
      )}
    </Dialog>
  )
}
