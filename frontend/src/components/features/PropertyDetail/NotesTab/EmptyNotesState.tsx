import { Card, CardContent } from '@/components/ui/card'
import { MessageSquare } from 'lucide-react'

export function EmptyNotesState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-sm font-medium text-muted-foreground">No notes yet</p>
        <p className="text-xs text-muted-foreground mt-1">Be the first to add a note</p>
      </CardContent>
    </Card>
  )
}


