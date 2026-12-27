import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "./button"

interface DialogProps {
  title: string
  closeLabel: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
  bodyClassName?: string
  bodyRef?: React.Ref<HTMLDivElement>
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Modal shell shared by every dialog: header with title and close button,
 * scrollable body, optional footer. Closes on Escape and backdrop click,
 * keeps focus inside and gives it back when closed.
 */
function Dialog({ title, closeLabel, onClose, children, footer, className, bodyClassName, bodyRef }: DialogProps) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const onCloseRef = React.useRef(onClose)
  const titleId = React.useId()

  React.useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  React.useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panelRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current()
        return
      }
      if (event.key !== "Tab" || !panelRef.current) return

      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter(item => item.getClientRects().length > 0)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === panelRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 animate-in fade-in duration-150 sm:items-center sm:p-6"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-lg bg-card text-card-foreground sm:max-h-[88vh] sm:rounded-lg",
          className
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b py-3 pr-3 pl-5 sm:pl-6">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={closeLabel}>
            <X className="size-5" />
          </Button>
        </header>
        <div ref={bodyRef} className={cn("min-h-0 flex-1 overflow-y-auto p-5 sm:p-6", bodyClassName)}>
          {children}
        </div>
        {footer && <footer className="shrink-0 border-t px-5 py-4 sm:px-6">{footer}</footer>}
      </div>
    </div>,
    document.body
  )
}

export { Dialog }
