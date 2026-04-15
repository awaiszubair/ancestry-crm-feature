import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, Check, FileCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { JsonResponseInspector } from '@/components/features/JsonResponseInspector/JsonResponseInspector'

interface ApiCallLogDisplayProps {
  log: {
    new_value: string
    notes?: string
  }
}

export function ApiCallLogDisplay({ log }: ApiCallLogDisplayProps) {
  const [showRequestBody, setShowRequestBody] = useState(false)
  const [showRawResponse, setShowRawResponse] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showInspector, setShowInspector] = useState(false)
  
  const notes = log.notes || ''
  const lines = notes.split('\n')
  const statusLine = lines[0] || ''
  
  // Extract HTTP Method
  const httpMethodLine = lines.find(line => line.startsWith('HTTP Method:'))
  const httpMethod = httpMethodLine ? httpMethodLine.replace('HTTP Method:', '').trim() : null
  
  // Extract Request URL
  const requestUrlLine = lines.find(line => line.startsWith('Request URL:'))
  const requestUrl = requestUrlLine ? requestUrlLine.replace('Request URL:', '').trim() : null
  
  // Extract Request Body/Parameters
  const requestBodyStart = notes.indexOf('Request Body/Parameters:')
  const fieldsUpdatedStart = notes.indexOf('Fields Updated on Platform:')
  const rawResponseStart = notes.indexOf('Raw API Response:')
  
  let requestBody: string | null = null
  if (requestBodyStart >= 0) {
    const endIndex = fieldsUpdatedStart >= 0 ? fieldsUpdatedStart : (rawResponseStart >= 0 ? rawResponseStart : notes.length)
    requestBody = notes.substring(requestBodyStart + 'Request Body/Parameters:'.length, endIndex).trim()
  }
  
  // Parse request body as JSON if possible
  let requestBodyJson: any = null
  if (requestBody) {
    try {
      requestBodyJson = JSON.parse(requestBody)
    } catch {
      // Not valid JSON, keep as string
    }
  }
  
  const fieldsUpdatedLine = lines.find(line => line.includes('Fields Updated on Platform:'))
  const rawResponse = rawResponseStart >= 0 ? notes.substring(rawResponseStart + 'Raw API Response:'.length).trim() : null
  
  let jsonData = null
  if (rawResponse) {
    try {
      jsonData = JSON.parse(rawResponse)
    } catch {
      // Not valid JSON, keep as string
    }
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    const textToCopy = jsonData ? JSON.stringify(jsonData, null, 2) : (rawResponse || '')
    
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const getHttpMethodColor = (method: string): string => {
    const upperMethod = method.toUpperCase()
    switch (upperMethod) {
      case 'GET':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20'
      case 'POST':
        return 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20'
      case 'PUT':
        return 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20'
      case 'PATCH':
        return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20'
      case 'DELETE':
        return 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
      default:
        return 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20'
    }
  }
  
  return (
    <div className="space-y-2">
      <div className="font-medium mb-1">API: {log.new_value}</div>
      {notes && (
        <div className="space-y-2">
          <div className="text-xs">
            <span className={statusLine.includes('Success') ? 'text-green-600 dark:text-green-400 font-medium' : 'text-red-600 dark:text-red-400 font-medium'}>
              {statusLine}
            </span>
          </div>
          
          {httpMethod && (
            <div className="text-xs">
              <span className="font-medium text-foreground">HTTP Method:</span>
              <span className={`ml-2 px-2 py-0.5 rounded text-xs font-medium font-mono border ${getHttpMethodColor(httpMethod)}`}>
                {httpMethod.toUpperCase()}
              </span>
            </div>
          )}
          
          {requestUrl && (
            <div className="text-xs">
              <span className="font-medium text-foreground">Request URL:</span>
              <div className="mt-1 p-2 bg-muted/50 rounded border font-mono text-[11px] break-all">
                {requestUrl}
              </div>
            </div>
          )}
          
          {requestBody && (
            <div className="mt-2 border rounded-md">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setShowRequestBody(!showRequestBody)}
                  className="flex-1 flex items-center justify-between px-3 py-2 text-xs font-medium hover:bg-muted/50 transition-colors"
                >
                  <span>Request Body/Parameters</span>
                  {showRequestBody ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
              {showRequestBody && (
                <div className="border-t bg-muted/30">
                  {requestBodyJson ? (
                    <div className="p-3 text-xs font-mono overflow-x-auto max-h-96 overflow-y-auto">
                      <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed">
                        {JSON.stringify(requestBodyJson, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="p-3 text-xs font-mono overflow-x-auto max-h-96 overflow-y-auto">
                      <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed">
                        {requestBody}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          {fieldsUpdatedLine && (
            <div className="text-xs">
              <span className="font-medium text-foreground">Fields Updated on Platform:</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {fieldsUpdatedLine.replace('Fields Updated on Platform:', '').trim().split(', ').map((field, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-primary/10 text-primary rounded text-xs font-medium">
                    {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {rawResponse && (
            <div className="mt-2 border rounded-md">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setShowRawResponse(!showRawResponse)}
                  className="flex-1 flex items-center justify-between px-3 py-2 text-xs font-medium hover:bg-muted/50 transition-colors"
                >
                  <span>Raw API Response</span>
                  {showRawResponse ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {jsonData && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowInspector(true)}
                    className="h-8 w-8 p-0 mr-1"
                    title="View Interactive Data"
                  >
                    <FileCode className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  className="h-8 w-8 p-0 mr-1"
                  title={copied ? 'Copied!' : 'Copy response'}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-green-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
              {showRawResponse && (
                <div className="border-t bg-muted/30">
                  {jsonData ? (
                    <div className="p-3 text-xs font-mono overflow-x-auto max-h-96 overflow-y-auto">
                      <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed">
                        {JSON.stringify(jsonData, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="p-3 text-xs font-mono overflow-x-auto max-h-96 overflow-y-auto">
                      <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed">
                        {rawResponse}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      
      {/* JSON Inspector Dialog */}
      {jsonData && (
        <JsonResponseInspector
          data={jsonData}
          open={showInspector}
          onOpenChange={setShowInspector}
          title="Raw API Response - Interactive View"
        />
      )}
    </div>
  )
}

