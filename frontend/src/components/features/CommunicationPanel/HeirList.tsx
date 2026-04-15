import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Heir {
  id: number
  name: string
  relationship?: string
  relationship_label?: string
  contact_status?: string
  last_contacted_at?: string
  [key: string]: any
}

interface HeirListProps {
  heirs: Heir[]
  selectedHeir: Heir | null
  onSelectHeir: (heir: Heir) => void
  getInitials: (name?: string) => string
  getLastContactedText: (heir: Heir) => string
  contactStatusConfig: Record<string, { label: string; color: string }>
}

export function HeirList({
  heirs,
  selectedHeir,
  onSelectHeir,
  getInitials,
  getLastContactedText,
  contactStatusConfig
}: HeirListProps) {
  return (
    <div className="w-[300px] border-r flex flex-col bg-slate-50/50">
      <div className="p-4 border-b bg-white">
        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
          Heirs ({heirs?.length || 0})
        </h3>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2">
          {heirs && heirs.length > 0 ? (
            heirs.map((heir, index) => {
              const isSelected = selectedHeir?.id === heir.id
              const statusConfig = contactStatusConfig[heir.contact_status ?? ''] ?? contactStatusConfig['']
              
              return (
                <button
                  key={`heir-${heir.id}-${index}`}
                  onClick={() => onSelectHeir(heir)}
                  className={cn(
                    "w-full flex items-start gap-3 p-3 rounded-lg text-left transition-all duration-200 relative",
                    isSelected 
                      ? "bg-primary/10 border-l-4 border-l-primary" 
                      : "hover:bg-white border-l-4 border-l-transparent"
                  )}
                >
                  <Avatar className="h-10 w-10 flex-shrink-0">
                    <AvatarFallback className={cn(
                      "text-sm font-medium",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-slate-200"
                    )}>
                      {getInitials(heir.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn(
                        "font-medium text-sm truncate",
                        isSelected && "text-primary"
                      )}>
                        {heir.name}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {heir.relationship_label || heir.relationship || 'Heir'}
                    </p>
                    {statusConfig.label ? (
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge 
                          variant="outline" 
                          className={cn("text-[10px] px-1.5 py-0", statusConfig.color)}
                        >
                          {statusConfig.label}
                        </Badge>
                      </div>
                    ) : null}
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {getLastContactedText(heir)}
                    </p>
                  </div>
                </button>
              )
            })
          ) : (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No heirs found
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}


