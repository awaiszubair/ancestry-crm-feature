import { useState, useEffect } from 'react'
import { format, parse } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// Hook to detect screen size
const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(query)
    if (media.matches !== matches) {
      setMatches(media.matches)
    }
    const listener = () => setMatches(media.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [matches, query])

  return matches
}

const PRESET_OPTIONS = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'Last 7 Days', value: 'last_7_days' },
  { label: 'Last 30 Days', value: 'last_30_days' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Previous Month', value: 'previous_month' },
  { label: 'This Year', value: 'this_year' },
  { label: 'All Time', value: 'all_time' },
] as const

interface DateRangeValue {
  from: string | null
  to: string | null
}

interface DateRangePickerProps {
  value: DateRangeValue | null
  onChange: (value: DateRangeValue) => void
  className?: string
}

export function DateRangePicker({
  value,
  onChange,
  className
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)
  const isMobile = useMediaQuery('(max-width: 640px)')

  // Convert value (which has string dates) to Date objects for the calendar
  const getDateRangeFromValue = (val: DateRangeValue | null): { from: Date | undefined, to: Date | undefined } => {
    if (!val || (!val.from && !val.to)) {
      return { from: undefined, to: undefined }
    }
    return {
      from: val.from ? parse(val.from, 'yyyy-MM-dd', new Date()) : undefined,
      to: val.to ? parse(val.to, 'yyyy-MM-dd', new Date()) : undefined
    }
  }

  const [dateRange, setDateRange] = useState<{ from: Date | undefined, to: Date | undefined }>(() => getDateRangeFromValue(value))

  // Sync with external value changes
  useEffect(() => {
    if (open) {
      setDateRange(getDateRangeFromValue(value))
    }
  }, [value, open])

  const getPresetDates = (preset: string): { from: Date | null, to: Date | null } => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)

    let from: Date | null = null
    let to: Date | null = today

    switch (preset) {
      case 'today':
        from = new Date(today)
        from.setHours(0, 0, 0, 0)
        to = today
        break
      case 'yesterday':
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)
        yesterday.setHours(0, 0, 0, 0)
        from = yesterday
        to = new Date(yesterday)
        to.setHours(23, 59, 59, 999)
        break
      case 'last_7_days':
        from = new Date(today)
        from.setDate(today.getDate() - 6)
        from.setHours(0, 0, 0, 0)
        break
      case 'last_30_days':
        from = new Date(today)
        from.setDate(today.getDate() - 29)
        from.setHours(0, 0, 0, 0)
        break
      case 'this_month':
        from = new Date(today.getFullYear(), today.getMonth(), 1)
        from.setHours(0, 0, 0, 0)
        break
      case 'previous_month':
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        from.setHours(0, 0, 0, 0)
        to = new Date(today.getFullYear(), today.getMonth(), 0)
        to.setHours(23, 59, 59, 999)
        break
      case 'this_year':
        from = new Date(today.getFullYear(), 0, 1)
        from.setHours(0, 0, 0, 0)
        break
      case 'all_time':
        from = null
        to = null
        break
      default:
        return { from: null, to: null }
    }

    return { from, to }
  }

  const handlePresetClick = (preset: string) => {
    setSelectedPreset(preset)
    const dates = getPresetDates(preset)
    setDateRange({ from: dates.from || undefined, to: dates.to || undefined })

    if (preset === 'all_time') {
      handleApply(null, null)
    } else {
      handleApply(dates.from, dates.to)
    }
  }

  const handleApply = (from: Date | null, to: Date | null) => {
    if (from || to) {
      onChange({
        from: from ? format(from, 'yyyy-MM-dd') : null,
        to: to ? format(to, 'yyyy-MM-dd') : null
      })
    } else {
      onChange({ from: null, to: null })
    }
    setOpen(false)
  }

  const handleCancel = () => {
    setDateRange(getDateRangeFromValue(value))
    setSelectedPreset(null)
    setOpen(false)
  }

  const formatDisplayDate = (dateStr: string): string => {
    try {
      const d = parse(dateStr, 'yyyy-MM-dd', new Date())
      return format(d, 'MMM d, yyyy')
    } catch {
      return dateStr
    }
  }

  const displayValue = (): string => {
    if (!value || (!value.from && !value.to)) {
      return 'All Time'
    }
    if (value.from && value.to) {
      const fromFormatted = formatDisplayDate(value.from)
      const toFormatted = formatDisplayDate(value.to)
      // If same year, omit year from the "from" date
      const fromYear = value.from.substring(0, 4)
      const toYear = value.to.substring(0, 4)
      if (fromYear === toYear) {
        const fromShort = format(parse(value.from, 'yyyy-MM-dd', new Date()), 'MMM d')
        return `${fromShort} - ${toFormatted}`
      }
      return `${fromFormatted} - ${toFormatted}`
    }
    if (value.from) {
      return `${formatDisplayDate(value.from)} - ...`
    }
    if (value.to) {
      return `... - ${formatDisplayDate(value.to)}`
    }
    return 'Select date range'
  }

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !dateRange.from && !dateRange.to && "text-muted-foreground",
              className
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
            <span className="truncate">{displayValue()}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-0"
          align="end"
          sideOffset={4}
        >
          <div className="flex flex-col sm:flex-row">
            {/* Preset Options Sidebar */}
            <div className="border-b sm:border-b-0 sm:border-r border-border p-2 bg-muted/50 flex-shrink-0">
              <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-x-visible sm:w-36 py-1 sm:py-0">
                {PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => handlePresetClick(preset.value)}
                    className={cn(
                      "whitespace-nowrap text-left px-3 py-1.5 text-sm rounded-md transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      selectedPreset === preset.value
                        ? "bg-primary/15 text-primary font-medium"
                        : "text-muted-foreground"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Calendar Area */}
            <div className="flex flex-col flex-1 min-w-0">
              <div className="p-3 flex-1">
                <Calendar
                  mode="range"
                  defaultMonth={dateRange.from || new Date()}
                  selected={dateRange}
                  onSelect={(range) => {
                    setDateRange(range || { from: undefined, to: undefined })
                    setSelectedPreset(null)
                  }}
                  numberOfMonths={isMobile ? 1 : 2}
                  className="rounded-md border-0"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 px-3 py-2 border-t border-border">
                <Button variant="outline" size="sm" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleApply(dateRange.from || null, dateRange.to || null)}
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
