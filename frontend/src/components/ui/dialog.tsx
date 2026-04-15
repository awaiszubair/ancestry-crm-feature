import * as React from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

const Dialog = ({ open, onOpenChange, children }: DialogProps) => {
  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ zIndex: 50 }}>
      <div
        className="fixed inset-0 bg-black/50"
        style={{ zIndex: 50 }}
        onClick={(e) => {
          // Use elementFromPoint to check what's actually under the cursor
          const elementUnderCursor = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement
          if (elementUnderCursor) {
            // Check if the element or any parent is the mention dropdown
            if (elementUnderCursor.closest('[data-mention-dropdown="true"]')) {
              return
            }
            // Check if element has high z-index (mention dropdown)
            const computedStyle = window.getComputedStyle(elementUnderCursor)
            const zIndex = parseInt(computedStyle.zIndex) || 0
            if (zIndex >= 9999) {
              return
            }
          }
          onOpenChange(false)
        }}
        onMouseDown={(e) => {
          // Use elementFromPoint to check what's actually under the cursor
          const elementUnderCursor = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement
          if (elementUnderCursor) {
            if (elementUnderCursor.closest('[data-mention-dropdown="true"]')) {
              e.stopPropagation()
              return
            }
            const computedStyle = window.getComputedStyle(elementUnderCursor)
            const zIndex = parseInt(computedStyle.zIndex) || 0
            if (zIndex >= 9999) {
              e.stopPropagation()
              return
            }
          }
        }}
      />
      <div className="relative" style={{ zIndex: 50 }}>{children}</div>
    </div>,
    document.body
  )
}

const DialogContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 sm:rounded-lg",
        className
      )}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      {...props}
    >
      {children}
    </div>
  )
})
DialogContent.displayName = "DialogContent"

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    )}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = "DialogTitle"

const DialogDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
DialogDescription.displayName = "DialogDescription"

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
}


