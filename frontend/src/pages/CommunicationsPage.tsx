import React, { useEffect } from 'react'
import { useCommunicationsPageLogic } from '@/hooks/useCommunicationsPageLogic'
import { markCommunicationsAsViewedGlobal } from '@/hooks/useSidebarLogic'
import { CommunicationsHeader } from '@/components/features/CommunicationsPage/CommunicationsHeader'
import { CommunicationsFilters } from '@/components/features/CommunicationsPage/CommunicationsFilters'
import { CommunicationsList } from '@/components/features/CommunicationsPage/CommunicationsList'
import { NewCommunicationDialog } from '@/components/features/CommunicationsPage/NewCommunicationDialog'
import { OutcomeDialog } from '@/components/features/CommunicationsPage/OutcomeDialog'
import { QuickDialDialog } from '@/components/features/CommunicationsPage/QuickDialDialog'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, MessageSquare } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

function CommunicationsPage({ user }: { user: any }) {
  useEffect(() => {
    document.title = 'Communications | Ancestry Bureau'
  }, [])
  
  const logic = useCommunicationsPageLogic()

  // Mark messages as viewed when Communications page is loaded
  useEffect(() => {
    markCommunicationsAsViewedGlobal()
  }, [])

  const clearFilters = () => {
    logic.setSearchQuery('')
    logic.setFilterType('all')
    logic.setFilterStatus('all')
    logic.setFilterOutcome('all')
    logic.setFilterAssignedTo('all')
    logic.setFilterProperty('all')
  }

  const resetNewCommDialog = () => {
    logic.setSmsMessage('')
    logic.setSelectedPropertyId('')
    logic.setSelectedHeirId('')
    logic.setSelectedPhoneNumber('')
    logic.setPropertySearchQuery('')
    logic.setShowPropertyDropdown(false)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <CommunicationsHeader
        totalCount={logic.totalCount}
        refreshing={logic.refreshing}
        twilioConfigured={logic.twilioConfigured}
        onRefresh={logic.refreshCommunications}
        onQuickDial={() => logic.setQuickDialOpen(true)}
        onNewCommunication={() => logic.setNewCommDialogOpen(true)}
      />

      <CommunicationsFilters
        twilioConfigured={logic.twilioConfigured}
        searchQuery={logic.searchQuery}
        onSearchChange={logic.setSearchQuery}
        filterType={logic.filterType}
        onFilterTypeChange={logic.setFilterType}
        filterStatus={logic.filterStatus}
        onFilterStatusChange={logic.setFilterStatus}
        filterProperty={logic.filterProperty}
        onFilterPropertyChange={logic.setFilterProperty}
        filterOutcome={logic.filterOutcome}
        onFilterOutcomeChange={logic.setFilterOutcome}
        filterAssignedTo={logic.filterAssignedTo}
        onFilterAssignedToChange={logic.setFilterAssignedTo}
        properties={logic.properties}
        users={logic.users}
        onClearFilters={clearFilters}
      />

      <main className="p-6">
        {!logic.twilioConfigured ? (
          <Card className="max-w-lg mx-auto mt-12">
            <CardContent className="p-8 text-center">
              <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-8 w-8 text-amber-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Telecommunication Provider Not Configured</h3>
              <p className="text-muted-foreground mb-4">
                Please configure your telecommunication provider (Twilio or CloudTalk) in Settings to enable SMS and calling features.
              </p>
              <Button variant="outline" onClick={() => logic.navigate('/settings')} className="cursor-pointer">
                Go to Settings
              </Button>
            </CardContent>
          </Card>
        ) : logic.loading ? (
          <Card className="border-slate-200 shadow-sm">
            <div className="divide-y divide-slate-100">
              {[1, 2, 3].map((groupIdx) => (
                <div key={groupIdx}>
                  <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-md" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <div>
                    {[1, 2].map((commIdx) => (
                      <div key={commIdx} className="px-5 py-4 flex items-start gap-4 border-b border-slate-50 last:border-b-0">
                        <div className="flex-shrink-0">
                          <Skeleton className="h-10 w-10 rounded-full" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                          <Skeleton className="h-4 w-full max-w-md" />
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-3 w-20" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <Skeleton className="h-6 w-20" />
                          <Skeleton className="h-8 w-8 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : logic.filteredCommunications.length === 0 ? (
          <Card className="max-w-lg mx-auto mt-12">
            <CardContent className="p-8 text-center">
              <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No Communications Found</h3>
              <p className="text-muted-foreground mb-4">
                {logic.searchQuery || logic.filterType !== 'all' || logic.filterStatus !== 'all' || logic.filterOutcome !== 'all'
                  ? 'Try adjusting your filters to see more results'
                  : 'Start by sending an SMS or making a call to a property heir'}
              </p>
              <Button onClick={() => logic.setNewCommDialogOpen(true)} className="cursor-pointer">
                <MessageSquare className="h-4 w-4 mr-2" />
                New Communication
              </Button>
            </CardContent>
          </Card>
        ) : (
          <CommunicationsList
            groups={logic.sortedGroups}
            formatTimeAgo={logic.formatTimeAgo}
            getInitials={logic.getInitials}
            truncateMessage={logic.truncateMessage}
            onUpdateOutcome={logic.openOutcomeDialog}
            onCallFromRow={logic.handleCallFromRow}
            hasMore={logic.hasMore}
            loadingMore={logic.loadingMore}
            onLoadMore={logic.loadMoreCommunications}
          />
        )}
      </main>

      <NewCommunicationDialog
        open={logic.newCommDialogOpen}
        onOpenChange={(open) => {
          logic.setNewCommDialogOpen(open)
          if (!open) resetNewCommDialog()
        }}
        commMode={logic.commMode}
        onCommModeChange={logic.setCommMode}
        selectedPropertyId={logic.selectedPropertyId}
        selectedPropertyDisplay={logic.selectedPropertyDisplay}
        propertySearchQuery={logic.propertySearchQuery}
        showPropertyDropdown={logic.showPropertyDropdown}
        filteredProperties={logic.filteredProperties}
        properties={logic.properties}
        heirs={logic.heirs}
        loadingHeirs={logic.loadingHeirs}
        selectedHeirId={logic.selectedHeirId}
        selectedPhoneNumber={logic.selectedPhoneNumber}
        smsMessage={logic.smsMessage}
        sending={logic.sending}
        onPropertySearchChange={logic.setPropertySearchQuery}
        onShowPropertyDropdownChange={logic.setShowPropertyDropdown}
        onSelectProperty={logic.handleSelectProperty}
        onClearPropertySelection={() => {
          logic.setSelectedPropertyId('')
          logic.setPropertySearchQuery('')
          logic.setShowPropertyDropdown(false)
        }}
        onSelectedHeirIdChange={logic.setSelectedHeirId}
        onSelectedPhoneNumberChange={logic.setSelectedPhoneNumber}
        onSmsMessageChange={logic.setSmsMessage}
        onSendSms={logic.handleSendSms}
        onMakeCall={logic.handleMakeCall}
        getPropertyOwnerName={logic.getPropertyOwnerName}
        getPropertyFullAddress={logic.getPropertyFullAddress}
      />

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

      <QuickDialDialog
        open={logic.quickDialOpen}
        onOpenChange={logic.setQuickDialOpen}
        mode={logic.quickDialMode}
        onModeChange={logic.setQuickDialMode}
        phone={logic.quickDialPhone}
        message={logic.quickDialMessage}
        sending={logic.quickDialSending}
        onPhoneChange={logic.setQuickDialPhone}
        onMessageChange={logic.setQuickDialMessage}
        onSendSms={logic.handleQuickDialSms}
        onMakeCall={logic.handleQuickDialCall}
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
    </div>
  )
}

export default CommunicationsPage

