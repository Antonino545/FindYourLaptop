import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-[#cba6f7] focus-visible:ring-[#cba6f7]/50 focus-visible:ring-[3px] aria-invalid:ring-[#f38ba8]/20 dark:aria-invalid:ring-[#f38ba8]/40 aria-invalid:border-[#f38ba8]",
  {
    variants: {
      variant: {
        default:
          "bg-[#cba6f7] text-[#1e1e2e] shadow-xs hover:bg-[#b4befe]",
        destructive:
          "bg-[#f38ba8] text-[#1e1e2e] shadow-xs hover:bg-[#eba0ac] focus-visible:ring-[#f38ba8]/20 dark:focus-visible:ring-[#f38ba8]/40 dark:bg-[#eba0ac]",
        outline:
          "border-[#cba6f7] bg-[#1e1e2e] text-[#cdd6f4] shadow-xs hover:bg-[#313244] hover:text-[#cdd6f4] dark:bg-[#181825] dark:border-[#cba6f7] dark:hover:bg-[#313244]",
        secondary:
          "bg-[#313244] text-[#cdd6f4] shadow-xs hover:bg-[#45475a]",
        ghost:
          "hover:bg-[#cba6f7]/20 text-[#cdd6f4] dark:hover:bg-[#cba6f7]/10",
        link: "text-[#cba6f7] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
