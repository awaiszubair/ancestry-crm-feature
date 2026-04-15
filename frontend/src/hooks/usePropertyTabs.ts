import { useSearchParams } from 'react-router-dom'

export function usePropertyTabs() {
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') || 'details'
  const heirsSubTab = (searchParams.get('subTab') || 'list') as 'list' | 'communications'

  const setActiveTab = (tab: string) => {
    const newParams = new URLSearchParams(searchParams)
    if (tab === 'details') {
      newParams.delete('tab')
      newParams.delete('subTab')
    } else {
      newParams.set('tab', tab)
      // Reset subTab when switching away from heirs tab
      if (tab !== 'heirs') {
        newParams.delete('subTab')
      } else if (!newParams.has('subTab')) {
        newParams.set('subTab', 'list')
      }
    }
    setSearchParams(newParams, { replace: true })
  }

  const setHeirsSubTab = (subTab: 'list' | 'communications') => {
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', 'heirs')
    newParams.set('subTab', subTab)
    setSearchParams(newParams, { replace: true })
  }

  return {
    activeTab,
    setActiveTab,
    heirsSubTab,
    setHeirsSubTab,
  }
}

