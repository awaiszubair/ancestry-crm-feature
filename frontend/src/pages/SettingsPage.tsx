import React, { useEffect } from 'react'
import { useSettingsPageLogic } from '@/hooks/useSettingsPageLogic'
import { ApiProviderCard } from '@/components/features/SettingsPage/ApiProviderCard'
import { Button } from '@/components/ui/button'
import { Save, Phone, Sparkles } from 'lucide-react'

function SettingsPage({ user }: { user: any }) {
  useEffect(() => {
    document.title = 'Settings | Ancestry Bureau'
  }, [])
  
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground">You need admin privileges to access this page.</p>
        </div>
      </div>
    )
  }

  const logic = useSettingsPageLogic()

  // Map icon strings to components
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    Phone,
    Sparkles
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-full px-4 py-4">
          <h1 className="text-2xl font-bold">Settings</h1>
        </div>
      </header>

      <main className="mx-auto max-w-full px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">API Configuration</h2>
            <p className="text-muted-foreground mb-6">
              Configure API credentials for external data providers. These credentials are stored securely and encrypted.
            </p>
          </div>

          {logic.saveError && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{logic.saveError}</p>
            </div>
          )}

          {logic.saveSuccess && (
            <div className="p-3 bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800 rounded-md">
              <p className="text-sm text-green-700 dark:text-green-300">API configuration saved successfully!</p>
            </div>
          )}

          {logic.loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : (
            <div className="space-y-6">
              {logic.apiProviders.map((provider) => {
                const providerWithIcon = {
                  ...provider,
                  icon: provider.icon ? iconMap[provider.icon] : undefined
                }
                return (
                  <ApiProviderCard
                    key={provider.name}
                    provider={providerWithIcon}
                    apiConfig={logic.apiConfig}
                    savedConfig={logic.savedConfig}
                    visibleFields={logic.visibleFields}
                    editingFields={logic.editingFields}
                    testingApi={logic.testingApi}
                    testResults={logic.testResults}
                    onInputChange={logic.handleInputChange}
                    onToggleVisibility={logic.toggleFieldVisibility}
                    onFocus={logic.handleFocus}
                    onTestApi={logic.testApi}
                  />
                )
              })}

              <div className="flex justify-end pt-4">
                <Button onClick={logic.handleSave} disabled={logic.saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {logic.saving ? 'Saving...' : 'Save All Settings'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default SettingsPage


