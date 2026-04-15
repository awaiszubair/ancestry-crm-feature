import React from 'react'
import { ApiCallLogDisplay } from '../ApiEnrichmentTab/ApiCallLogDisplay'

interface ChangeLog {
  id: number
  field_name: string
  field_display_name?: string
  old_value?: string
  new_value?: string
  changed_by_name?: string
  change_source: string
  notes?: string
  created_at: string
}

interface ChangeLogItemProps {
  log: ChangeLog
}

export function ChangeLogItem({ log }: ChangeLogItemProps) {
  const getSourceLabel = (source: string) => {
    const labels: Record<string, string> = {
      'user': 'User',
      'attom_api': 'Pre-Data API',
      'reapi': 'RE API',
      'doxpop_api': 'Court Records API',
      'enformion_api': 'Skip Trace API',
      'heirs_scraper': 'Heirs Scraper',
      'csv_upload': 'CSV Upload'
    }
    return labels[source] || 'System'
  }

  return (
    <div className="border-b pb-4 last:border-b-0">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-sm">
              {log.field_name === 'api_call' ? 'API Call' : log.field_display_name}
            </span>
            <span className="text-xs px-2 py-1 bg-muted rounded">
              {getSourceLabel(log.change_source)}
            </span>
          </div>
          <div className="text-sm text-muted-foreground space-y-1">
            {log.field_name === 'api_call' ? (
              <ApiCallLogDisplay log={{ new_value: log.new_value || '', notes: log.notes }} />
            ) : (
              <>
                <div>
                  <span className="font-medium">From:</span>{' '}
                  <span className={log.old_value ? '' : 'text-muted-foreground italic'}>
                    {log.old_value || '(empty)'}
                  </span>
                </div>
                <div>
                  <span className="font-medium">To:</span>{' '}
                  <span className={log.new_value ? '' : 'text-muted-foreground italic'}>
                    {log.new_value || '(empty)'}
                  </span>
                </div>
                {log.notes && (
                  <div className="text-xs italic text-muted-foreground mt-1">
                    {log.notes}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div>{new Date(log.created_at).toLocaleString()}</div>
          {log.changed_by_name && (
            <div className="mt-1">{log.changed_by_name}</div>
          )}
        </div>
      </div>
    </div>
  )
}

