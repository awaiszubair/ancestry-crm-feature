import { Users, Phone } from 'lucide-react'

interface HeirsSubTabsProps {
  activeSubTab: 'list' | 'communications'
  onSubTabChange: (tab: 'list' | 'communications') => void
}

export function HeirsSubTabs({ activeSubTab, onSubTabChange }: HeirsSubTabsProps) {
  return (
    <div className="border-b">
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => onSubTabChange('list')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'list'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users className="h-4 w-4" />
          Heirs List
        </button>
        <button
          type="button"
          onClick={() => onSubTabChange('communications')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'communications'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Phone className="h-4 w-4" />
          Communications
        </button>
      </div>
    </div>
  )
}


