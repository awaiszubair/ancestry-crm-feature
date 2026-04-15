import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { MessageSquare, Sparkles, RefreshCw, ChevronDown, Send, Bot, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface MessageInputProps {
  messageText: string
  sending: boolean
  selectedHeir: { phone?: string; phone_numbers?: HeirPhoneNumber[]; name: string } | null
  aiConfigured: boolean
  showAiPanel: boolean
  aiMessageType: string
  aiSuggestion: string | null
  aiLoading: boolean
  aiAutoResponseEnabled?: boolean
  togglingAutoResponse?: boolean
  textareaRef: React.RefObject<HTMLTextAreaElement>
  onMessageTextChange: (text: string) => void
  onSendMessage: () => void
  onShowAiPanelChange: (show: boolean) => void
  onAiMessageTypeChange: (type: string) => void
  onGenerateAiMessage: () => void
  onUseAiSuggestion: () => void
  onToggleAutoResponse?: () => void
}

// Helper to get first valid phone number from heir
function getValidPhoneNumber(heir: { phone?: string; phone_numbers?: HeirPhoneNumber[] } | null): string | null {
  if (!heir) return null
  
  // First check phone_numbers for valid numbers (not marked as bad)
  if (heir.phone_numbers && heir.phone_numbers.length > 0) {
    const validNumber = heir.phone_numbers.find(pn => !pn.is_bad && pn.phone && pn.phone.trim())
    if (validNumber) {
      return validNumber.phone
    }
  }
  
  // Fallback to legacy phone field if it's not marked as bad in phone_numbers
  if (heir.phone) {
    const isBadInNumbers = heir.phone_numbers?.some(pn => pn.phone === heir.phone && pn.is_bad)
    if (!isBadInNumbers) {
      return heir.phone
    }
  }
  
  return null
}

export function MessageInput({
  messageText,
  sending,
  selectedHeir,
  aiConfigured,
  showAiPanel,
  aiMessageType,
  aiSuggestion,
  aiLoading,
  aiAutoResponseEnabled = false,
  togglingAutoResponse = false,
  textareaRef,
  onMessageTextChange,
  onSendMessage,
  onShowAiPanelChange,
  onAiMessageTypeChange,
  onGenerateAiMessage,
  onUseAiSuggestion,
  onToggleAutoResponse
}: MessageInputProps) {
  const validPhone = getValidPhoneNumber(selectedHeir)
  return (
    <div className="border-t bg-white p-4 flex-shrink-0">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors bg-primary text-primary-foreground"
          >
            <MessageSquare className="h-3 w-3" />
            SMS
          </button>
        </div>
        
        {aiConfigured && (
          <div className="flex items-center gap-2">
            {onToggleAutoResponse && (
              <div className="flex items-center gap-2 px-2">
                <Bot className={cn(
                  "h-3.5 w-3.5",
                  aiAutoResponseEnabled ? "text-purple-600" : "text-muted-foreground"
                )} />
                <Label 
                  htmlFor="auto-response-toggle" 
                  className="text-xs font-medium cursor-pointer"
                >
                  AI Auto-Response
                </Label>
                {togglingAutoResponse ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                ) : (
                  <Switch
                    id="auto-response-toggle"
                    checked={aiAutoResponseEnabled}
                    onCheckedChange={onToggleAutoResponse}
                    disabled={togglingAutoResponse}
                    className="scale-75"
                  />
                )}
              </div>
            )}
            <button
              onClick={() => onShowAiPanelChange(!showAiPanel)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                showAiPanel
                  ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white shadow-md"
                  : "bg-gradient-to-r from-violet-50 to-purple-50 text-purple-700 hover:from-violet-100 hover:to-purple-100 border border-purple-200"
              )}
            >
              <Sparkles className="h-3 w-3" />
              AI Suggest
              <ChevronDown className={cn("h-3 w-3 transition-transform", showAiPanel && "rotate-180")} />
            </button>
          </div>
        )}
      </div>
      
      <AnimatePresence>
        {showAiPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-3 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-lg p-3 border border-purple-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium text-purple-900">AI Message Suggestion</span>
                </div>
                <select
                  value={aiMessageType}
                  onChange={(e) => {
                    onAiMessageTypeChange(e.target.value)
                  }}
                  className="text-xs bg-white border border-purple-200 rounded px-2 py-1 text-purple-700 focus:outline-none focus:ring-1 focus:ring-purple-400"
                >
                  <option value="initial">Initial Outreach</option>
                  <option value="followup">Follow-up</option>
                  <option value="offer">Present Offer</option>
                  <option value="urgent">Urgent (Auction)</option>
                  <option value="friendly_reminder">Friendly Reminder</option>
                </select>
              </div>
              
              {aiSuggestion ? (
                <div className="space-y-2">
                  <div className="bg-white rounded-md p-3 text-sm text-slate-700 border border-purple-100">
                    {aiSuggestion}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-purple-600">
                      {aiSuggestion.length} characters
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onGenerateAiMessage}
                        disabled={aiLoading}
                        className="h-7 text-xs border-purple-200 text-purple-700 hover:bg-purple-50"
                      >
                        <RefreshCw className={cn("h-3 w-3 mr-1", aiLoading && "animate-spin")} />
                        Regenerate
                      </Button>
                      <Button
                        size="sm"
                        onClick={onUseAiSuggestion}
                        className="h-7 text-xs bg-purple-600 hover:bg-purple-700"
                      >
                        Use This
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center py-4">
                  <Button
                    onClick={onGenerateAiMessage}
                    disabled={aiLoading || !selectedHeir}
                    className="bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 text-white shadow-md"
                  >
                    {aiLoading ? (
                      <>
                        <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate Message
                      </>
                    )}
                  </Button>
                </div>
              )}
              
              <p className="text-[10px] text-purple-500 mt-2 text-center">
                AI suggestions are based on heir info, property details, and past communications
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          placeholder="Type your message..."
          value={messageText}
          onChange={(e) => onMessageTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              onSendMessage()
            }
          }}
          className="min-h-[44px] max-h-[120px] resize-none"
          rows={1}
        />
        <Button
          onClick={onSendMessage}
          disabled={sending || !messageText.trim() || !validPhone}
          className="h-[44px] px-4 cursor-pointer"
        >
          {sending ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
      {!validPhone && (
        <p className="text-xs text-amber-600 mt-2">
          This heir doesn't have a valid phone number. Add one in the Heirs List tab.
        </p>
      )}
      {messageText.length > 0 && (
        <p className="text-xs text-muted-foreground mt-2 text-right">
          {messageText.length}/160 characters
        </p>
      )}
    </div>
  )
}


