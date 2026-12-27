import * as React from "react"

import { cn } from "@/lib/utils"

interface ChipProps extends React.ComponentProps<"button"> {
  selected: boolean
}

/** Single-choice option button, shared by filters, budget presets and feedback reasons. */
function Chip({ selected, className, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "min-h-9 rounded-md border px-3 py-1.5 text-left text-sm transition-colors duration-150",
        selected
          ? "border-foreground bg-foreground font-semibold text-background"
          : "border-border bg-card text-foreground hover:border-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Chip }
