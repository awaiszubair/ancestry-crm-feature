import { Clock, FileText, MessageSquare, Zap, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PropertyNavigation } from '@/hooks/usePropertyNavigation'

interface PropertyDetailTabsProps {
  activeTab: string
  onTabChange: (tab: string) => void
  navigation?: PropertyNavigation
  editing?: boolean
}

export function PropertyDetailTabs({ activeTab, onTabChange, navigation, editing }: PropertyDetailTabsProps) {
  return (
    <div className="mb-4 sm:mb-6 border-b">
      <div className="flex items-center gap-1 sm:gap-2 -mx-4 sm:mx-0 px-4 sm:px-0">
        <div className="flex gap-1 sm:gap-2 overflow-x-auto scrollbar-hide">
        <button
          type="button"
          onClick={() => onTabChange('details')}
          className={`px-3 sm:px-4 py-2 sm:py-2 font-medium text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-1 sm:gap-2 whitespace-nowrap min-h-[44px] cursor-pointer ${
            activeTab === 'details'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText className="h-4 w-4" />
          Details
        </button>
        <button
          type="button"
          onClick={() => onTabChange('communication')}
          className={`px-3 sm:px-4 py-2 sm:py-2 font-medium text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-1 sm:gap-2 whitespace-nowrap min-h-[44px] ${
            activeTab === 'communication'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Communication
        </button>
        <button
          type="button"
          onClick={() => onTabChange('api')}
          className={`px-3 sm:px-4 py-2 sm:py-2 font-medium text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-1 sm:gap-2 whitespace-nowrap min-h-[44px] ${
            activeTab === 'api'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Zap className="h-4 w-4" />
          API Enrichment
        </button>
        <button
          type="button"
          onClick={() => onTabChange('changelog')}
          className={`px-3 sm:px-4 py-2 sm:py-2 font-medium text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-1 sm:gap-2 whitespace-nowrap min-h-[44px] cursor-pointer ${
            activeTab === 'changelog'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Clock className="h-4 w-4" />
          Change Log
        </button>
        </div>
        {navigation?.hasNavigation && (
          <div className="flex items-center gap-1 ml-auto shrink-0 pb-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={navigation.goToPrev}
              disabled={navigation.prevId === null || editing}
              title="Previous property"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums min-w-[3ch] text-center whitespace-nowrap">
              {navigation.currentIndex + 1} / {navigation.totalCount}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={navigation.goToNext}
              disabled={navigation.nextId === null || editing}
              title="Next property"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

