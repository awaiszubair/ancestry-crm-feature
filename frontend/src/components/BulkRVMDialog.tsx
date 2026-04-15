import React, { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Mic, Users, Loader2 } from 'lucide-react'

interface HeirPhoneNumber {
    id?: number
    phone: string
    is_bad: boolean
}

interface Heir {
    id: number
    name: string
    phone?: string
    phone_numbers?: HeirPhoneNumber[]
    [key: string]: any
}

interface BulkRVMDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    heirs: Heir[]
    onSend: (heirIds: number[], voiceId: string, messageTemplate: string) => Promise<void>
}

export function BulkRVMDialog({ open, onOpenChange, heirs, onSend }: BulkRVMDialogProps) {
    const [selectedHeirIds, setSelectedHeirIds] = useState<number[]>([])
    const [voiceId, setVoiceId] = useState<string>('Matthew')
    const [messageTemplate, setMessageTemplate] = useState('')
    const [isSending, setIsSending] = useState(false)

    const variables = [
        { label: 'Heir Name', value: '{name}' },
        { label: 'Address', value: '{property_address}' },
        { label: 'City', value: '{property_city}' },
        { label: 'Owner Name', value: '{owner_name}' },
    ]

    const insertVariable = (variable: string) => {
        setMessageTemplate((prev) => prev + variable)
    }

    const toggleHeir = (id: number) => {
        setSelectedHeirIds((prev) =>
            prev.includes(id) ? prev.filter((heirId) => heirId !== id) : [...prev, id]
        )
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Mic className="h-5 w-5 text-primary" />
                        Drop AI Voicemails
                    </DialogTitle>
                    <DialogDescription>
                        Select contacts and generate dynamic AI voicemails.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    <div className="space-y-3">
                        <label className="text-sm font-medium flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            Select Targets ({selectedHeirIds.length} selected)
                        </label>
                        <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-2 bg-slate-50">
                            {heirs.map((heir) => {
                                const hasPhone = heir.phone || (heir.phone_numbers && heir.phone_numbers.length > 0)
                                return (
                                    <div key={heir.id} className="flex items-center space-x-2 px-2">
                                        <input
                                            type="checkbox"
                                            id={`heir-${heir.id}`}
                                            checked={selectedHeirIds.includes(heir.id)}
                                            onChange={() => toggleHeir(heir.id)}
                                            disabled={!hasPhone}
                                            className="rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50"
                                        />
                                        <label
                                            htmlFor={`heir-${heir.id}`}
                                            className={`text-sm ${!hasPhone ? 'text-gray-400' : 'text-gray-700 cursor-pointer'}`}
                                        >
                                            {heir.name} {!hasPhone && '(No valid phone)'}
                                        </label>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-sm font-medium">AI Voice Actor</label>
                        <Select value={voiceId} onValueChange={setVoiceId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a voice..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="a3e9f4e2-cbbd-404d-a4b6-41aea87d9a4e">Default</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium">AI Script Template</label>
                        </div>
                        <Textarea
                            placeholder="Hi {name}, I'm calling about the property at {property_address}..."
                            value={messageTemplate}
                            onChange={(e) => setMessageTemplate(e.target.value)}
                            className="min-h-[120px] resize-none"
                        />
                        <div className="flex flex-wrap gap-2 pt-1">
                            {variables.map((v) => (
                                <Button
                                    key={v.value}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => insertVariable(v.value)}
                                    className="h-7 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 border-none cursor-pointer"
                                >
                                    + {v.label}
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSending}>
                        Cancel
                    </Button>
                    <Button
                        onClick={async () => {
                            setIsSending(true)
                            try {
                                await onSend(selectedHeirIds, voiceId, messageTemplate)
                                onOpenChange(false)
                                setMessageTemplate('')
                                setSelectedHeirIds([])
                            } finally {
                                setIsSending(false)
                            }
                        }}
                        disabled={isSending || selectedHeirIds.length === 0 || !messageTemplate}
                        className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                        {isSending ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Dropping...
                            </>
                        ) : (
                            'Drop Voicemails'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}