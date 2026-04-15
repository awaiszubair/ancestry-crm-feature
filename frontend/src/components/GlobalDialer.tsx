import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Phone, MessageSquare, X, Send, PhoneCall, History, AlertCircle } from 'lucide-react'
import { useGlobalDialerLogic } from '@/hooks/useGlobalDialerLogic'
import { RecentCommunications } from '@/components/features/GlobalDialer/RecentCommunications'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatPhoneNumber } from '@/utils/phoneFormatter'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface GlobalDialerProps {
  collapsed?: boolean
}

function GlobalDialer({ collapsed }: GlobalDialerProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const logic = useGlobalDialerLogic()

  useEffect(() => {
    if (isOpen) {
      logic.checkTwilioConfig()
      logic.fetchRecentCommunications()
    }
  }, [isOpen])

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="default"
            size={collapsed ? "icon" : "default"}
            className={collapsed ? "h-10 w-10" : ""}
          >
            <Phone className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Quick Dial</span>}
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Quick Dial
            </SheetTitle>
            <SheetDescription>
              Send SMS or make calls to any number without selecting a property.
            </SheetDescription>
          </SheetHeader>

          {logic.loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : !logic.twilioConfigured ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-amber-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Telecommunication Provider Not Configured</h3>
              <p className="text-muted-foreground">
                Please configure your telecommunication provider (Twilio or CloudTalk) in Settings to enable SMS and calling features.
              </p>
            </div>
          ) : (
            <div className="space-y-6 mt-6">
              <div className="flex gap-2">
                <Button
                  variant={logic.mode === 'sms' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => logic.setMode('sms')}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  SMS
                </Button>
                <Button
                  variant={logic.mode === 'call' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => logic.setMode('call')}
                >
                  <PhoneCall className="h-4 w-4 mr-2" />
                  Call
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={logic.phoneNumber}
                  onChange={(e) => {
                    const formatted = formatPhoneNumber(e.target.value)
                    logic.setPhoneNumber(formatted)
                  }}
                  maxLength={14}
                />
              </div>

              {logic.mode === 'sms' && (
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Type your message here..."
                    value={logic.message}
                    onChange={(e) => logic.setMessage(e.target.value)}
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {logic.message.length}/160 characters
                  </p>
                </div>
              )}

              <Button
                onClick={logic.mode === 'sms' ? logic.handleSendSms : logic.handleMakeCall}
                disabled={logic.sending || !logic.phoneNumber.trim() || (logic.mode === 'sms' && !logic.message.trim())}
                className="w-full"
              >
                {logic.sending ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    {logic.mode === 'sms' ? 'Sending...' : 'Connecting...'}
                  </>
                ) : (
                  <>
                    {logic.mode === 'sms' ? (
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

              <div className="border-t pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <History className="h-4 w-4 text-muted-foreground" />
                  <h3 className="font-semibold text-sm">Recent Communications</h3>
                </div>
                <RecentCommunications
                  communications={logic.recentCommunications}
                  loading={logic.loadingRecent}
                  formatTimeAgo={logic.formatTimeAgo}
                  onQuickDial={logic.handleQuickDial}
                />
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={logic.errorDialog.isOpen} onOpenChange={logic.errorDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.errorDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.errorDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={logic.errorDialog.closeDialog}>
              {logic.errorDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={logic.successDialog.isOpen} onOpenChange={logic.successDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.successDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.successDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={logic.successDialog.closeDialog}>
              {logic.successDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default GlobalDialer

