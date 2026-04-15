import React, { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2, CheckCircle, XCircle, Clock } from 'lucide-react'

interface ApiLastRunStatus {
  success: boolean
  error_message?: string | null
  last_run_at: string
  changed_by_email?: string | null
  changed_by_name?: string | null
}

interface ApiCardProps {
  title: string
  description: string
  apiName: string
  loading: boolean
  result: { success: boolean; message?: string; error?: string; fields_updated?: string[] } | null
  lastRunStatus?: ApiLastRunStatus | null
  onEnrich: () => void
}

export function ApiCard({ title, description, apiName, loading, result, lastRunStatus, onEnrich }: ApiCardProps) {
  // Debug logging
  useEffect(() => {
    if (lastRunStatus) {
      console.log(`ApiCard ${apiName} - lastRunStatus:`, lastRunStatus)
    } else {
      console.log(`ApiCard ${apiName} - no lastRunStatus`)
    }
  }, [apiName, lastRunStatus])

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    } catch {
      return dateString
    }
  }

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">{title}</h3>
        {result ? (
          result.success ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )
        ) : lastRunStatus ? (
          lastRunStatus.success ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        {description}
      </p>
      
      {/* Last Run Status - Show when available */}
      {lastRunStatus && (
        <div className={`mb-4 p-3 rounded-md text-sm border ${
          lastRunStatus.success 
            ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800' 
            : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800'
        } ${result ? 'opacity-75' : ''}`}>
          <div className="flex items-start gap-2">
            <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="font-medium">
                {result ? 'Previous run' : 'Last run'}: {formatDate(lastRunStatus.last_run_at)}
              </div>
              <div className="text-xs mt-1">
                {lastRunStatus.success ? (
                  <span className="text-green-700 dark:text-green-400">Status: Success</span>
                ) : (
                  <div>
                    <span className="text-red-700 dark:text-red-400">Status: Failed</span>
                    {lastRunStatus.error_message && (
                      <div className="mt-1 text-red-600 dark:text-red-400">
                        {lastRunStatus.error_message}
                      </div>
                    )}
                  </div>
                )}
                {lastRunStatus.changed_by_name && (
                  <div className="mt-1 text-muted-foreground">
                    By: {lastRunStatus.changed_by_name}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <Button
        onClick={onEnrich}
        disabled={loading}
        className="w-full"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Fetching...
          </>
        ) : (
          `Fetch from ${title}`
        )}
      </Button>
      {result && (
        <div className={`mt-3 p-3 rounded-md text-sm ${
          result.success 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {result.success ? (
            <div>
              <p className="font-medium">{result.message}</p>
              {result.fields_updated && result.fields_updated.length > 0 && (
                <p className="mt-1 text-xs">
                  Updated: {result.fields_updated.join(', ')}
                </p>
              )}
            </div>
          ) : (
            <p>{result.error}</p>
          )}
        </div>
      )}
    </div>
  )
}

