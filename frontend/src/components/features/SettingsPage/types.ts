export interface ApiProviderFieldOption {
  value: string
  label: string
}

export interface ApiProviderFieldDef {
  key: string
  label: string
  placeholder?: string
  type?: 'select' | 'toggle'
  options?: ApiProviderFieldOption[]
  /**
   * Conditional field display:
   * - For AI provider card: showWhen matches `ai_provider` ("anthropic" | "openai")
   * - For Telecom provider card: showWhen matches `communication_provider` ("twilio" | "cloudtalk")
   */
  showWhen?: string
}

export interface ApiProviderDef {
  name: string
  description: string
  docsUrl: string
  testApiName?: string
  icon?: string
  isAiProvider?: boolean
  fields: ApiProviderFieldDef[]
}


