import React from 'react'
import { ApiCard } from './ApiCard'

interface ApiLastRunStatus {
  success: boolean
  error_message?: string | null
  last_run_at: string
  changed_by_email?: string | null
  changed_by_name?: string | null
}

interface ApiEnrichmentTabProps {
  apiLoading: Record<string, boolean>
  apiResults: Record<string, any>
  lastApiRunStatus?: Record<string, ApiLastRunStatus | null>
  onApiEnrichment: (apiName: string) => void
}

export function ApiEnrichmentTab({ apiLoading, apiResults, lastApiRunStatus, onApiEnrichment }: ApiEnrichmentTabProps) {
  const apis = [
    {
      name: 'attom',
      title: 'Pre-Data API',
      description: 'Fetches property owner, value, auction date, and judgment information.'
    },
    {
      name: 'reapi',
      title: 'RE API',
      description: 'Fetches property owner, value, and judgment information.'
    },
    {
      name: 'doxpop',
      title: 'Court Records API',
      description: 'Fetches auction date and judgment information from court records.'
    },
    {
      name: 'enformion',
      title: 'Skip Trace API',
      description: 'Fetches relative and contact information for heirs.'
    }
  ]

  return (
    <div className="space-y-6">
      <div className="border rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Manual API Enrichment</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Manually trigger API calls to enrich this property with data from external sources. 
          All API calls will be logged in the Change Log.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {apis.map((api) => (
            <ApiCard
              key={api.name}
              title={api.title}
              description={api.description}
              apiName={api.name}
              loading={apiLoading[api.name] || false}
              result={apiResults[api.name] || null}
              lastRunStatus={lastApiRunStatus?.[api.name] || null}
              onEnrich={() => onApiEnrichment(api.name)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

