import { useState } from 'react'

interface ConfirmDialogConfig {
  title: string
  description: string
  onConfirm: () => void
  confirmText: string
  cancelText?: string
  variant?: 'default' | 'destructive'
}

interface UseConfirmDialogReturn {
  isOpen: boolean
  openDialog: (dialogConfig: Partial<ConfirmDialogConfig>) => void
  closeDialog: () => void
  confirm: () => void
  config: ConfirmDialogConfig
}

/**
 * Custom hook for managing confirmation dialogs
 * @returns {UseConfirmDialogReturn} - { isOpen, openDialog, closeDialog, confirm, config }
 */
export function useConfirmDialog(): UseConfirmDialogReturn {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [config, setConfig] = useState<ConfirmDialogConfig>({
    title: 'Confirm',
    description: 'Are you sure?',
    onConfirm: () => {},
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    variant: 'default'
  })

  const openDialog = (dialogConfig: Partial<ConfirmDialogConfig>): void => {
    setConfig({
      ...config,
      ...dialogConfig
    })
    setIsOpen(true)
  }

  const closeDialog = (): void => {
    setIsOpen(false)
  }

  const confirm = (): void => {
    if (config.onConfirm) {
      config.onConfirm()
    }
    closeDialog()
  }

  return {
    isOpen,
    openDialog,
    closeDialog,
    confirm,
    config
  }
}
