import { ApiProviderDef } from './types'

export const API_PROVIDERS: ApiProviderDef[] = [
  {
    name: 'Pre-Data API Credentials',
    description: 'Property data, foreclosure data, ownership information, and more',
    docsUrl: 'https://www.attomdata.com/solutions/property-data-api/',
    testApiName: 'attom',
    fields: [
      { key: 'attom_test_key', label: 'Test Key' },
      { key: 'attom_production_key', label: 'Production key' },
    ],
  },
  {
    name: 'Real Estate API Credentials',
    description: 'API testing and automation platform',
    docsUrl: 'https://docs.reapi.com/',
    testApiName: 'reapi',
    fields: [{ key: 'reapi_x_api_key', label: 'x-api-key' }],
  },
  {
    name: 'Court Records API Credentials',
    description: 'Court records and legal document access',
    docsUrl: 'https://api.doxpop.com/index.html',
    testApiName: 'doxpop',
    fields: [
      { key: 'doxpop_username', label: 'Username' },
      { key: 'doxpop_password', label: 'Password' },
    ],
  },
  {
    name: 'Skip Trace API Credentials',
    description: 'People search and contact information',
    docsUrl: 'https://go.enformion.com/developer-apis/',
    testApiName: 'enformion',
    fields: [
      { key: 'enformion_username', label: 'Username' },
      { key: 'enformion_password', label: 'Password' },
    ],
  },
  {
    name: 'Telecommunication Provider',
    description: 'SMS and Voice calling for heir communication. Select your preferred provider.',
    docsUrl: 'https://www.twilio.com/docs',
    icon: 'Phone',
    fields: [
      {
        key: 'communication_provider',
        label: 'Provider',
        type: 'select',
        options: [
          { value: 'twilio', label: 'Twilio' },
          { value: 'cloudtalk', label: 'CloudTalk' },
        ],
      },
      { key: 'twilio_account_sid', label: 'Twilio Account SID', showWhen: 'twilio' },
      { key: 'twilio_auth_token', label: 'Twilio Auth Token', showWhen: 'twilio' },
      { key: 'twilio_phone_number', label: 'Twilio Phone Number', placeholder: '+1234567890', showWhen: 'twilio' },
      { key: 'cloudtalk_api_id', label: 'CloudTalk API ID', showWhen: 'cloudtalk' },
      { key: 'cloudtalk_api_key', label: 'CloudTalk API Key', showWhen: 'cloudtalk' },
      { key: 'cloudtalk_phone_number', label: 'CloudTalk Phone Number', placeholder: '+1234567890', showWhen: 'cloudtalk' },
    ],
  },
  {
    name: 'AI Message Generation',
    description: 'AI-powered SMS message suggestions based on heir and property context. Choose your preferred provider.',
    docsUrl: 'https://docs.anthropic.com',
    icon: 'Sparkles',
    isAiProvider: true,
    fields: [
      {
        key: 'ai_provider',
        label: 'AI Provider',
        type: 'select',
        options: [
          { value: 'anthropic', label: 'Anthropic (Claude)' },
          { value: 'openai', label: 'OpenAI (GPT)' },
        ],
      },
      { key: 'anthropic_api_key', label: 'Anthropic API Key', placeholder: 'sk-ant-...', showWhen: 'anthropic' },
      { key: 'openai_api_key', label: 'OpenAI API Key', placeholder: 'sk-...', showWhen: 'openai' },
      { key: 'ai_auto_response_enabled', label: 'Enable Auto-Response', type: 'toggle' },
    ],
  },
]


