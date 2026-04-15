import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MessageSquare, PhoneCall, Send, Zap } from 'lucide-react'

interface QuickDialDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'sms' | 'call'
  onModeChange: (mode: 'sms' | 'call') => void
  phone: string
  message: string
  sending: boolean
  onPhoneChange: (value: string) => void
  onMessageChange: (value: string) => void
  onSendSms: () => void
  onMakeCall: () => void
}

export function QuickDialDialog({
  open,
  onOpenChange,
  mode,
  onModeChange,
  phone,
  message,
  sending,
  onPhoneChange,
  onMessageChange,
  onSendSms,
  onMakeCall
}: QuickDialDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Quick Dial
          </DialogTitle>
          <DialogDescription>
            Send SMS or make calls to any number without selecting a property.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex gap-2">
            <Button
              variant={mode === 'sms' ? 'default' : 'outline'}
              className="flex-1 cursor-pointer"
              onClick={() => onModeChange('sms')}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              SMS
            </Button>
            <Button
              variant={mode === 'call' ? 'default' : 'outline'}
              className="flex-1 cursor-pointer"
              onClick={() => onModeChange('call')}
            >
              <PhoneCall className="h-4 w-4 mr-2" />
              Call
            </Button>
          </div>

          <div className="space-y-2">
            <Label>Phone Number</Label>
            <Input
              type="tel"
              placeholder="+1 (555) 123-4567"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
            />
          </div>

          {mode === 'sms' && (
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Type your message here..."
                value={message}
                onChange={(e) => onMessageChange(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground text-right">
                {message.length}/160 characters
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={mode === 'sms' ? onSendSms : onMakeCall}
            disabled={sending || !phone.trim() || (mode === 'sms' && !message.trim())}
            className="cursor-pointer"
          >
            {sending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                {mode === 'sms' ? 'Sending...' : 'Connecting...'}
              </>
            ) : (
              <>
                {mode === 'sms' ? (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send SMS
                  </>
                ) : (
                  <>
                    <PhoneCall className="h-4 w-4 mr-2" />
                    Make Call
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


