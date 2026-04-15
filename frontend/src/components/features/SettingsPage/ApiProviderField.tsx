import React from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Eye, EyeOff } from 'lucide-react'
import { formatPhoneNumber, unformatPhoneNumber } from '@/utils/phoneFormatter'
import { ApiProviderFieldDef } from './types'

interface ApiProviderFieldProps {
  field: ApiProviderFieldDef
  providerIsAiProvider?: boolean
  apiConfig: Record<string, string | boolean>
  savedConfig: Record<string, string | boolean>
  visibleFields: Record<string, boolean>
  editingFields: Record<string, boolean>
  onInputChange: (key: string, value: string | boolean) => void
  onToggleVisibility: (key: string) => void
  onFocus: (key: string) => void
}

const maskValue = (value: string): string => {
  if (!value || value.length <= 4) return value
  return '••••••••' + value.slice(-4)
}

export function ApiProviderField({
  field,
  providerIsAiProvider,
  apiConfig,
  savedConfig,
  visibleFields,
  editingFields,
  onInputChange,
  onToggleVisibility,
  onFocus,
}: ApiProviderFieldProps) {
  // Conditional display for AI provider card fields
  if (providerIsAiProvider && field.showWhen) {
    const aiProvider = String(apiConfig.ai_provider || '')
    if (aiProvider !== field.showWhen) return null
  }

  // Conditional display for telecommunication provider fields
  // Hide fields that don't match the selected communication provider
  if (!providerIsAiProvider && field.showWhen && (field.showWhen === 'twilio' || field.showWhen === 'cloudtalk')) {
    const communicationProvider = String(apiConfig.communication_provider || '')
    if (communicationProvider !== field.showWhen) return null
  }

  const value = apiConfig[field.key]
  const savedValue = savedConfig[field.key]

  const isPhone = field.key.includes('phone')
  const isSelect = field.type === 'select'
  const isToggle = field.type === 'toggle'

  const isEditing = Boolean(editingFields[field.key])
  const isVisible = Boolean(visibleFields[field.key])
  const hasSavedValue = Boolean(savedValue && savedValue === value)

  if (isToggle) {
    return (
      <div key={field.key} className="flex items-start space-x-3 py-2">
        <Checkbox
          id={field.key}
          checked={Boolean(value)}
          onCheckedChange={(checked) => onInputChange(field.key, checked === true)}
          className="mt-1"
        />
        <div className="flex-1">
          <Label htmlFor={field.key} className="text-sm font-medium leading-none cursor-pointer">
            {field.label}
          </Label>
          {field.key === 'ai_auto_response_enabled' && (
            <p className="text-xs text-muted-foreground mt-1">
              When enabled, the system will automatically generate and send AI-powered responses to inbound SMS messages from heirs.
            </p>
          )}
        </div>
      </div>
    )
  }

  if (isSelect) {
    const selectValue = String(value || field.options?.[0]?.value || '')
    return (
      <div key={field.key} className="space-y-2">
        <Label htmlFor={field.key}>{field.label}</Label>
        <Select value={selectValue} onValueChange={(v) => onInputChange(field.key, v)}>
          <SelectTrigger id={field.key}>
            <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {field.key === 'communication_provider' && (
          <p className="text-xs text-muted-foreground">
            {String(apiConfig.communication_provider || '') === 'twilio'
              ? 'Using Twilio for SMS and voice calls'
              : 'Using CloudTalk for SMS and voice calls'}
          </p>
        )}
      </div>
    )
  }

  if (isPhone) {
    const phoneValue = typeof value === 'string' ? value : ''
    // Format for display (handles +1 prefix)
    const formattedValue = formatPhoneNumber(phoneValue)
    return (
      <div key={field.key} className="space-y-2">
        <Label htmlFor={field.key}>{field.label}</Label>
        <Input
          id={field.key}
          type="tel"
          value={formattedValue}
          onChange={(e) => {
            const formatted = formatPhoneNumber(e.target.value)
            const unformatted = unformatPhoneNumber(formatted)
            onInputChange(field.key, unformatted)
          }}
          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
          maxLength={18} // Increased to accommodate +1 (XXX) XXX-XXXX format
        />
      </div>
    )
  }

  const textValue = typeof value === 'string' ? value : ''

  return (
    <div key={field.key} className="space-y-2">
      <Label htmlFor={field.key}>{field.label}</Label>
      <div className="relative">
        {hasSavedValue && !isEditing ? (
          <Input
            id={field.key}
            type="text"
            value={maskValue(textValue)}
            onFocus={() => onFocus(field.key)}
            readOnly
            className="cursor-pointer bg-muted/50"
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
          />
        ) : (
          <>
            <Input
              id={field.key}
              type={isVisible ? 'text' : 'password'}
              value={textValue}
              onChange={(e) => onInputChange(field.key, e.target.value)}
              onFocus={() => onFocus(field.key)}
              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => onToggleVisibility(field.key)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </>
        )}
      </div>
    </div>
  )
}


