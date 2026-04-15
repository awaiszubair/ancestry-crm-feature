import React from 'react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ExternalLink, TestTube } from 'lucide-react'
import { ApiProviderField } from './ApiProviderField'
import { ApiProviderFieldDef } from './types'

interface ApiProvider {
  name: string
  description: string
  docsUrl: string
  testApiName?: string
  icon?: React.ComponentType<{ className?: string }>
  isAiProvider?: boolean
  fields: ApiProviderFieldDef[]
}

interface ApiProviderCardProps {
  provider: ApiProvider
  apiConfig: Record<string, string | boolean>
  savedConfig: Record<string, string | boolean>
  visibleFields: Record<string, boolean>
  editingFields: Record<string, boolean>
  testingApi: string | null
  testResults: Record<string, { success: boolean; message?: string; error?: string; status_code?: number }>
  onInputChange: (key: string, value: string | boolean) => void
  onToggleVisibility: (key: string) => void
  onFocus: (key: string) => void
  onTestApi: (apiName: string) => void
}

export function ApiProviderCard({
  provider,
  apiConfig,
  savedConfig,
  visibleFields,
  editingFields,
  testingApi,
  testResults,
  onInputChange,
  onToggleVisibility,
  onFocus,
  onTestApi
}: ApiProviderCardProps) {
  const Icon = provider.icon

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              {Icon && <Icon className="h-5 w-5" />}
              {provider.name}
            </CardTitle>
            <CardDescription className="mt-1">
              {provider.description}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {provider.testApiName && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onTestApi(provider.testApiName!)}
                disabled={testingApi === provider.testApiName}
                className="flex items-center gap-2"
              >
                <TestTube className="h-4 w-4" />
                {testingApi === provider.testApiName ? 'Testing...' : 'Test API'}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              asChild
            >
              <a
                href={provider.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Docs
              </a>
            </Button>
          </div>
        </div>
        {provider.testApiName && testResults[provider.testApiName] && (
          <div className={`mt-3 p-3 rounded-md ${
            testResults[provider.testApiName].success
              ? 'bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800'
              : 'bg-red-50 border border-red-200 dark:bg-red-950 dark:border-red-800'
          }`}>
            <p className={`text-sm ${
              testResults[provider.testApiName].success
                ? 'text-green-700 dark:text-green-300'
                : 'text-red-700 dark:text-red-300'
            }`}>
              {testResults[provider.testApiName].success ? (
                <span className="font-semibold">✓ {testResults[provider.testApiName].message || 'API test successful'}</span>
              ) : (
                <span className="font-semibold">✗ {testResults[provider.testApiName].error || 'API test failed'}</span>
              )}
              {!testResults[provider.testApiName].success && testResults[provider.testApiName].status_code && (
                <span className="ml-2 text-xs opacity-75">
                  (Status: {testResults[provider.testApiName].status_code})
                </span>
              )}
            </p>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {provider.fields.map((field) => (
          <ApiProviderField
            key={field.key}
            field={field}
            providerIsAiProvider={provider.isAiProvider}
            apiConfig={apiConfig}
            savedConfig={savedConfig}
            visibleFields={visibleFields}
            editingFields={editingFields}
            onInputChange={onInputChange}
            onToggleVisibility={onToggleVisibility}
            onFocus={onFocus}
          />
        ))}
      </CardContent>
    </Card>
  )
}

