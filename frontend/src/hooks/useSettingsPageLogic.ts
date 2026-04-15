import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { API_PROVIDERS } from '@/components/features/SettingsPage/apiProviders'
import { ApiProviderDef } from '@/components/features/SettingsPage/types'

interface ApiConfig {
  attom_test_key: string
  attom_production_key: string
  reapi_x_api_key: string
  doxpop_username: string
  doxpop_password: string
  enformion_username: string
  enformion_password: string
  communication_provider: string
  twilio_account_sid: string
  twilio_auth_token: string
  twilio_phone_number: string
  cloudtalk_api_id: string
  cloudtalk_api_key: string
  cloudtalk_phone_number: string
  openai_api_key: string
  anthropic_api_key: string
  ai_provider: string
  ai_auto_response_enabled: boolean
}

export function useSettingsPageLogic() {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [apiConfig, setApiConfig] = useState<ApiConfig>({
    attom_test_key: '',
    attom_production_key: '',
    reapi_x_api_key: '',
    doxpop_username: '',
    doxpop_password: '',
    enformion_username: '',
    enformion_password: '',
    communication_provider: 'twilio',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_phone_number: '',
    cloudtalk_api_id: '',
    cloudtalk_api_key: '',
    cloudtalk_phone_number: '',
    openai_api_key: '',
    anthropic_api_key: '',
    ai_provider: 'anthropic',
    ai_auto_response_enabled: false,
  })
  const [savedConfig, setSavedConfig] = useState<Partial<ApiConfig>>({})
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({})
  const [editingFields, setEditingFields] = useState<Record<string, boolean>>({})
  const [testingApi, setTestingApi] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({})

  useEffect(() => {
    fetchApiConfig()
  }, [])

  const fetchApiConfig = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/settings/api-config/`, {
        withCredentials: true,
      })
      if (response.data && Object.keys(response.data).length > 0) {
        // Ensure boolean fields are properly converted
        const configData = { ...response.data }
        if (typeof configData.ai_auto_response_enabled !== 'boolean') {
          configData.ai_auto_response_enabled = Boolean(configData.ai_auto_response_enabled)
        }
        setApiConfig(prev => ({ ...prev, ...configData }))
        setSavedConfig(configData)
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Error fetching API config:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (key: keyof ApiConfig, value: string | boolean) => {
    setApiConfig(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setSaveError('')
      setSaveSuccess(false)
      await axios.post(`${API_URL}/settings/api-config/`, apiConfig, {
        withCredentials: true,
      })
      setSavedConfig({ ...apiConfig })
      setEditingFields({})
      setVisibleFields({})
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (error: any) {
      console.error('Error saving API config:', error)
      setSaveError(error.response?.data?.error || 'Error saving API configuration. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const toggleFieldVisibility = (key: string) => {
    setVisibleFields(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const toggleFieldEditing = (key: string) => {
    setEditingFields(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const resetField = (key: keyof ApiConfig) => {
    const savedValue = savedConfig[key] || ''
    setApiConfig(prev => ({
      ...prev,
      [key]: savedValue
    }))
    setEditingFields(prev => {
      const newFields = { ...prev }
      delete newFields[key]
      return newFields
    })
  }

  const testApi = async (apiName: string) => {
    setTestingApi(apiName)
    try {
      const response = await axios.post(`${API_URL}/settings/test-api/`, {
        api_name: apiName,
      }, {
        withCredentials: true,
      })
      setTestResults(prev => ({
        ...prev,
        [apiName]: {
          success: response.data.success,
          message: response.data.message || (response.data.success ? 'API test successful!' : 'API test failed')
        }
      }))
    } catch (error: any) {
      setTestResults(prev => ({
        ...prev,
        [apiName]: {
          success: false,
          message: error.response?.data?.error || 'API test failed'
        }
      }))
    } finally {
      setTestingApi(null)
    }
  }

  const handleFocus = (key: string) => {
    setEditingFields(prev => ({ ...prev, [key]: true }))
  }
  const apiProviders: ApiProviderDef[] = API_PROVIDERS

  return {
    loading,
    saving,
    saveError,
    saveSuccess,
    apiConfig,
    savedConfig,
    visibleFields,
    editingFields,
    testingApi,
    testResults,
    handleInputChange,
    handleSave,
    toggleFieldVisibility,
    testApi,
    handleFocus,
    apiProviders
  }
}

