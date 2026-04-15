import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotificationSettings } from '@/hooks/useNotificationSettings'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Bell, ArrowLeft, Volume2 } from 'lucide-react'
import { isNotificationSoundEnabled, setNotificationSoundEnabled, playNotificationSound } from '@/utils/soundUtils'

const notificationTypeLabels: Record<string, { label: string; description: string }> = {
  property_assigned: {
    label: 'Property Assigned',
    description: 'Receive notifications when a property is assigned to you',
  },
  status_changed: {
    label: 'Property Status Changed',
    description: 'Receive notifications when a property status changes',
  },
  heir_status_changed: {
    label: 'Heir Status Changed',
    description: 'Receive notifications when an heir\'s contact status changes',
  },
  note_added: {
    label: 'Note Added',
    description: 'Receive notifications when a note is added to a property',
  },
  note_mention: {
    label: 'Note Mention',
    description: 'Receive notifications when you are mentioned in a note',
  },
  system: {
    label: 'System Notifications',
    description: 'Receive system and administrative notifications',
  },
}

function NotificationSettingsPage({ user }: { user: any }) {
  const navigate = useNavigate()
  const [soundEnabled, setSoundEnabled] = useState(isNotificationSoundEnabled())
  
  useEffect(() => {
    document.title = 'Notification Settings | Ancestry Bureau'
    setSoundEnabled(isNotificationSoundEnabled())
  }, [])

  const { settings, loading, saving, error, success, toggleSetting } = useNotificationSettings()
  
  const handleSoundToggle = (enabled: boolean) => {
    setNotificationSoundEnabled(enabled)
    setSoundEnabled(enabled)
    // Play a test sound when enabling
    if (enabled) {
      playNotificationSound('notification').catch((error) => {
        console.warn('Failed to play test sound:', error)
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading notification settings...</p>
        </div>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Failed to load notification settings</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-full px-4 py-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Bell className="h-6 w-6" />
            <h1 className="text-2xl font-bold">Notification Settings</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-full px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <p className="text-muted-foreground">
              Choose which types of notifications you want to receive. You can change these settings at any time.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-3 bg-green-50 border border-green-200 dark:bg-green-950 dark:border-green-800 rounded-md">
              <p className="text-sm text-green-700 dark:text-green-300">
                Notification settings updated successfully!
              </p>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Volume2 className="h-5 w-5" />
                Sound Settings
              </CardTitle>
              <CardDescription>
                Control notification sound preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-start justify-between space-x-4 rounded-lg border p-4">
                <div className="flex-1 space-y-1">
                  <Label htmlFor="sound-enabled" className="text-base font-medium cursor-pointer">
                    Play Notification Sound
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Play a sound when you receive new notifications or communications
                  </p>
                </div>
                <Switch
                  id="sound-enabled"
                  checked={soundEnabled}
                  onCheckedChange={handleSoundToggle}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Toggle notifications on or off for each type of activity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {Object.entries(notificationTypeLabels).map(([key, { label, description }]) => {
                const settingKey = key as keyof typeof settings
                const isEnabled = settings[settingKey] as boolean

                return (
                  <div
                    key={key}
                    className="flex items-start justify-between space-x-4 rounded-lg border p-4"
                  >
                    <div className="flex-1 space-y-1">
                      <Label htmlFor={key} className="text-base font-medium cursor-pointer">
                        {label}
                      </Label>
                      <p className="text-sm text-muted-foreground">{description}</p>
                    </div>
                    <Switch
                      id={key}
                      checked={isEnabled}
                      onCheckedChange={() => toggleSetting(settingKey)}
                      disabled={saving}
                    />
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

export default NotificationSettingsPage
