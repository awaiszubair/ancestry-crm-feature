import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, MessageSquare, Search, X } from 'lucide-react'
import { useCommunicationPanelLogic } from '@/hooks/useCommunicationPanelLogic'
import { markCommunicationsAsViewedGlobal } from '@/hooks/useSidebarLogic'
import { HeirList } from '@/components/features/CommunicationPanel/HeirList'
import { ConversationHeader } from '@/components/features/CommunicationPanel/ConversationHeader'
import { MessageThread } from '@/components/features/CommunicationPanel/MessageThread'
import { MessageInput } from '@/components/features/CommunicationPanel/MessageInput'
import { OutcomeDialog } from '@/components/features/CommunicationPanel/OutcomeDialog'
import { CallDialog } from '@/components/features/CommunicationPanel/CallDialog'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Mic } from 'lucide-react'
import { BulkRVMDialog } from '@/components/BulkRVMDialog'
import { Button } from '@/components/ui/button'

const contactStatusConfig: Record<string, { label: string; color: string }> = {
  '': { label: '', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  attempted: { label: 'Attempted', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  contact_made: { label: 'Contact Made', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  do_not_call: { label: 'Do Not Call', color: 'bg-red-100 text-red-800 border-red-300' },
}

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface CommunicationPanelProps {
  propertyId: number
  heirs: Array<{
    id: number
    name: string
    phone?: string
    phone_numbers?: HeirPhoneNumber[]
    relationship?: string
    relationship_label?: string
    contact_status?: string
    last_contacted_at?: string
    [key: string]: any
  }>
  onHeirUpdate?: () => void
  initialHeirId?: number
}

function CommunicationPanel({ propertyId, heirs, onHeirUpdate, initialHeirId }: CommunicationPanelProps) {
  const logic = useCommunicationPanelLogic(propertyId, heirs, onHeirUpdate, initialHeirId)

  // Mark messages as viewed when a thread is opened
  useEffect(() => {
    if (logic.selectedHeir) {
      markCommunicationsAsViewedGlobal()
    }
  }, [logic.selectedHeir])

  if (logic.loading) {
    return (
      <Card className="h-[calc(100vh-200px)] min-h-[600px]">
        <CardContent className="h-full flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </CardContent>
      </Card>
    )
  }

  if (!logic.twilioConfigured) {
    return (
      <Card className="h-[calc(100vh-200px)] min-h-[600px]">
        <CardContent className="h-full flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-4 text-center max-w-md">
            <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">Telecommunication Provider Not Configured</h3>
              <p className="text-muted-foreground">
                Please configure your telecommunication provider (Twilio or CloudTalk) in Settings to enable SMS and calling features.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="h-[calc(100vh-200px)] min-h-[600px] overflow-hidden">
        <div className="flex h-full">
          <div className="w-[300px] border-r flex flex-col bg-slate-50">

            {/* The Button goes IN HERE, at the top of the column */}
            <div className="p-4 border-b border-slate-200 bg-white">
              <Button
                onClick={() => logic.setBulkRVMDialogOpen(true)}
                className="w-full bg-violet-600 hover:bg-violet-700 text-white shadow-sm"
              >
                <Mic className="h-4 w-4 mr-2" />
                Drop Bulk AI Voicemail
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <HeirList
                heirs={heirs}
                selectedHeir={logic.selectedHeir}
                onSelectHeir={logic.handleSelectHeir}
                getInitials={logic.getInitials}
                getLastContactedText={logic.getLastContactedText}
                contactStatusConfig={contactStatusConfig}
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-white">
            <AnimatePresence mode="wait">
              {logic.selectedHeir ? (
                <motion.div
                  key={logic.selectedHeir.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col h-full"
                >
                  <ConversationHeader
                    selectedHeir={logic.selectedHeir}
                    getInitials={logic.getInitials}
                    onMakeCall={logic.handleMakeCall}
                    selectedPhoneNumber={logic.selectedPhoneNumber}
                    onPhoneNumberChange={logic.setSelectedPhoneNumber}
                    getAllValidPhoneNumbers={logic.getAllValidPhoneNumbers}
                  />

                  {/* Search Input */}
                  <div className="px-4 pt-2 pb-2 border-b bg-white">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Search messages..."
                        value={logic.searchQuery}
                        onChange={(e) => logic.setSearchQuery(e.target.value)}
                        className="pl-8 pr-8 h-8 text-sm"
                      />
                      {logic.searchQuery && (
                        <button
                          onClick={() => logic.setSearchQuery('')}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <MessageThread
                    loading={logic.loadingComms}
                    loadingMore={logic.loadingMore}
                    hasMore={logic.hasMore}
                    groupedMessages={logic.groupedMessages}
                    formatTime={logic.formatTime}
                    formatDate={logic.formatDate}
                    onUpdateOutcome={logic.openOutcomeDialog}
                    onLoadMore={logic.loadMoreMessages}
                    messagesEndRef={logic.messagesEndRef}
                  />

                  <div className="flex-shrink-0">
                    <MessageInput
                      messageText={logic.messageText}
                      sending={logic.sending}
                      selectedHeir={logic.selectedHeir}
                      aiConfigured={logic.aiConfigured}
                      showAiPanel={logic.showAiPanel}
                      aiMessageType={logic.aiMessageType}
                      aiSuggestion={logic.aiSuggestion}
                      aiLoading={logic.aiLoading}
                      aiAutoResponseEnabled={logic.aiAutoResponseEnabled}
                      togglingAutoResponse={logic.togglingAutoResponse}
                      textareaRef={logic.textareaRef}
                      onMessageTextChange={logic.setMessageText}
                      onSendMessage={logic.handleSendMessage}
                      onShowAiPanelChange={logic.setShowAiPanel}
                      onAiMessageTypeChange={logic.setAiMessageType}
                      onGenerateAiMessage={() => logic.generateAiMessage()}
                      onUseAiSuggestion={logic.useAiSuggestion}
                      onToggleAutoResponse={logic.toggleAutoResponse}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex-1 flex flex-col items-center justify-center text-center p-8"
                >
                  <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                    <MessageSquare className="h-10 w-10 text-slate-300" />
                  </div>
                  <h3 className="font-semibold text-lg text-slate-700 mb-2">
                    Select an heir to start communicating
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Choose an heir from the list on the left to view conversation history and send messages.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Card>

      <OutcomeDialog
        open={logic.outcomeDialogOpen}
        onOpenChange={logic.setOutcomeDialogOpen}
        outcomeValue={logic.outcomeValue}
        outcomeNotes={logic.outcomeNotes}
        savingOutcome={logic.savingOutcome}
        onOutcomeValueChange={logic.setOutcomeValue}
        onOutcomeNotesChange={logic.setOutcomeNotes}
        onUpdate={logic.handleUpdateOutcome}
      />

      <CallDialog
        open={logic.callInProgress}
        onOpenChange={logic.handleCloseCallDialog}
        activeCall={logic.activeCall}
        cancelingCall={logic.cancelingCall}
        onCancelCall={logic.handleCancelCall}
      />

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

      <BulkRVMDialog
        open={logic.bulkRVMDialogOpen}
        onOpenChange={logic.setBulkRVMDialogOpen}
        heirs={heirs}
        onSend={logic.handleSendBulkRVM}
      />
    </>
  )
}

export default CommunicationPanel

