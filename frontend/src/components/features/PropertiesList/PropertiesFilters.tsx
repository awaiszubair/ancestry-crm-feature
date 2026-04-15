import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Search, Filter, X, Columns } from 'lucide-react'

interface ActiveFilter {
  key: string
  label: string
  value: any
}

interface PropertiesFiltersProps {
  globalSearch: string
  onGlobalSearchChange: (value: string) => void
  activeFilters: ActiveFilter[]
  onRemoveFilter: (key: string) => void
  onClearFilters: () => void
  onOpenFilterDrawer: () => void
  onColumnConfigClick: () => void
}

export function PropertiesFilters({
  globalSearch,
  onGlobalSearchChange,
  activeFilters,
  onRemoveFilter,
  onClearFilters,
  onOpenFilterDrawer,
  onColumnConfigClick
}: PropertiesFiltersProps) {
  return (
    <Card className="mb-4 sm:mb-6">
      <CardContent className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex-1 min-w-[150px] sm:min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search properties..."
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                className="pl-10 pr-16"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span className="text-xs">Clear</span>
                </button>
              )}
            </div>
          </div>
          <Button 
            variant="outline" 
            size="icon"
            onClick={onOpenFilterDrawer}
            className={`relative min-h-[44px] min-w-[44px] ${activeFilters.length > 0 ? 'border-primary' : ''}`}
          >
            <Filter className="h-4 w-4" />
            {activeFilters.length > 0 && (
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-primary border-2 border-background"></span>
            )}
          </Button>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onColumnConfigClick}
                  className="min-h-[44px] min-w-[44px]"
                >
                  <Columns className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Table configuration</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {activeFilters.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearFilters} className="min-h-[44px]">
              <X className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Clear Filters</span>
              <span className="sm:hidden">Clear</span>
            </Button>
          )}
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {activeFilters.map(filter => (
              <Badge key={filter.key} variant="secondary" className="gap-1">
                {filter.label}: {filter.value}
                <button
                  onClick={() => onRemoveFilter(filter.key)}
                  className="ml-1 hover:bg-secondary/80 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

