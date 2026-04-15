import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Send, Loader2, Sparkles, RefreshCw, Bot } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatPhoneNumber } from '@/utils/phoneFormatter'
import { cn } from '@/lib/utils'
import { useHeirSMSDialog } from '@/hooks/useHeirSMSDialog'
import type { Heir } from './HeirCard'

interface HeirSMSDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  heir: Heir | null
  propertyId: string | undefined
  onSuccess?: () => void
  /** Pre-select this phone number when the dialog opens (e.g. when user clicked a specific number) */
  initialSelectedPhone?: string
}

export function HeirSMSDialog({ open, onOpenChange, heir, propertyId, onSuccess, initialSelectedPhone }: HeirSMSDialogProps) {
  const logic = useHeirSMSDialog({ heir, propertyId, onSuccess, initialSelectedPhone })

  useEffect(() => {
    if (!open) {
      logic.setSmsMessage('')
      logic.setErrorMessage(null)
    }
  }, [open])

  const hasPhones = logic.validPhoneNumbers.length > 0
  const canSend = heir && logic.selectedPhoneNumber && logic.smsMessage.trim() && propertyId

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send SMS</DialogTitle>
          <DialogDescription>
            {heir ? `Message ${heir.name}${hasPhones ? ` (${logic.validPhoneNumbers.length} number${logic.validPhoneNumbers.length > 1 ? 's' : ''})` : ''}` : 'Select an heir'}
          </DialogDescription>
        </DialogHeader>

        {!heir ? (
          <p className="text-sm text-muted-foreground py-4">No heir selected.</p>
        ) : !hasPhones ? (
          <p className="text-sm text-muted-foreground py-4">This heir has no valid phone numbers.</p>
        ) : (
          <div className="space-y-4 py-4">
            {logic.validPhoneNumbers.length > 1 && (
              <div className="space-y-2">
                <Label>Phone number</Label>
                <Select value={logic.selectedPhoneNumber} onValueChange={logic.setSelectedPhoneNumber}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose number" />
                  </SelectTrigger>
                  <SelectContent>
                    {logic.validPhoneNumbers.map((pn, idx) => (
                      <SelectItem key={pn.id ?? idx} value={pn.phone}>
                        {formatPhoneNumber(pn.phone)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {logic.aiConfigured && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-purple-600" />
                    <Label htmlFor="heir-sms-auto-response" className="text-sm cursor-pointer">AI Auto-Response</Label>
                    {logic.togglingAutoResponse ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : (
                      <Switch
                        id="heir-sms-auto-response"
                        checked={logic.aiAutoResponseEnabled}
                        onCheckedChange={logic.toggleAutoResponse}
                        disabled={logic.togglingAutoResponse}
                      />
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={logic.aiMessageType}
                    onChange={(e) => logic.setAiMessageType(e.target.value)}
                    className="text-xs bg-background border border-input rounded px-2 py-1.5 text-foreground"
                  >
                    <option value="initial">Initial Outreach</option>
                    <option value="followup">Follow-up</option>
                    <option value="offer">Present Offer</option>
                    <option value="urgent">Urgent (Auction)</option>
                    <option value="friendly_reminder">Friendly Reminder</option>
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={logic.generateAiMessage}
                    disabled={logic.aiLoading}
                    className="gap-1.5 text-purple-700 border-purple-200 hover:bg-purple-50"
                  >
                    {logic.aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    AI Suggest
                  </Button>
                </div>
              </div>
            )}

            <AnimatePresence>
              {logic.aiSuggestion && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="rounded-lg border border-purple-200 bg-purple-50/50 p-3 space-y-2"
                >
                  <p className="text-xs font-medium text-purple-900">AI suggestion</p>
                  <p className="text-sm text-foreground">{logic.aiSuggestion}</p>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={logic.generateAiMessage} disabled={logic.aiLoading}>
                      <RefreshCw className={cn('h-3 w-3 mr-1', logic.aiLoading && 'animate-spin')} /> Regenerate
                    </Button>
                    <Button type="button" size="sm" onClick={logic.useAiSuggestion} className="bg-purple-600 hover:bg-purple-700">
                      Use this
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Type your message..."
                value={logic.smsMessage}
                onChange={(e) => logic.setSmsMessage(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground text-right">{logic.smsMessage.length}/160</p>
            </div>

            {logic.errorMessage && (
              <p className="text-sm text-destructive">{logic.errorMessage}</p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          {heir && hasPhones && (
            <Button
              onClick={logic.handleSendSms}
              disabled={logic.sending || !canSend}
              className="cursor-pointer"
            >
              {logic.sending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</> : <><Send className="h-4 w-4 mr-2" /> Send SMS</>}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
