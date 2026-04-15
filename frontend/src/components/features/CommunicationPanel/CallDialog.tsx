import React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Phone, PhoneOff } from 'lucide-react'
import { formatPhoneForDisplay } from '@/utils/phoneFormatter'

interface CallDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeCall: { heirName: string; phoneNumber: string } | null
  cancelingCall: boolean
  onCancelCall: () => void
}

export function CallDialog({
  open,
  onOpenChange,
  activeCall,
  cancelingCall,
  onCancelCall
}: CallDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <div className="flex flex-col items-center py-6">
          <div className="relative mb-6">
            <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center">
              <Phone className="h-8 w-8 text-emerald-600" />
            </div>
            <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-75" />
            <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-50" style={{ animationDelay: '0.5s' }} />
          </div>
          
          <h3 className="text-lg font-semibold mb-1">Calling...</h3>
          <p className="text-muted-foreground text-sm mb-1">{activeCall?.heirName}</p>
          <p className="text-muted-foreground text-xs font-mono">{activeCall?.phoneNumber ? formatPhoneForDisplay(activeCall.phoneNumber) : ''}</p>
          
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Your call is being connected. Click below to cancel if needed.
          </p>
          
          <Button
            variant="destructive"
            size="lg"
            onClick={onCancelCall}
            disabled={cancelingCall}
            className="mt-6 w-full cursor-pointer"
          >
            {cancelingCall ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                Canceling...
              </>
            ) : (
              <>
                <PhoneOff className="h-4 w-4 mr-2" />
                Cancel Call
              </>
            )}
          </Button>
          
          <button
            onClick={() => onOpenChange(false)}
            className="mt-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Close (keep call active)
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}


