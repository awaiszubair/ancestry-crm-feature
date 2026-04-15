import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface NotificationSettings {
  id?: number
  user?: number
  property_assigned: boolean
  status_changed: boolean
  heir_status_changed: boolean
  note_added: boolean
  note_mention: boolean
  system: boolean
  created_at?: string
  updated_at?: string
}

export function useNotificationSettings() {
  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await axios.get(`${API_URL}/notifications/settings/`, {
        withCredentials: true,
      })
      setSettings(response.data)
    } catch (err: any) {
      console.error('Error fetching notification settings:', err)
      setError(err.response?.data?.error || 'Failed to load notification settings')
    } finally {
      setLoading(false)
    }
  }

  const updateSettings = async (updatedSettings: Partial<NotificationSettings>) => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)
      const response = await axios.put(
        `${API_URL}/notifications/settings/update/`,
        updatedSettings,
        {
          withCredentials: true,
        }
      )
      setSettings(response.data.data || response.data)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      console.error('Error updating notification settings:', err)
      setError(err.response?.data?.error || 'Failed to update notification settings')
      throw err
    } finally {
      setSaving(false)
    }
  }

  const toggleSetting = async (settingKey: keyof NotificationSettings) => {
    if (!settings) return
    
    const newValue = !settings[settingKey]
    const updatedSettings = { ...settings, [settingKey]: newValue }
    
    try {
      await updateSettings({ [settingKey]: newValue })
      setSettings(updatedSettings)
    } catch (err) {
      // Error is already handled in updateSettings
    }
  }

  return {
    settings,
    loading,
    saving,
    error,
    success,
    updateSettings,
    toggleSetting,
    refetch: fetchSettings,
  }
}
