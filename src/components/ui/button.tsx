import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium text-white transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Solid blue pill ("Get started")
        default:
          "bg-[#2c5ff6] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-[#1f4cdb] active:bg-[#183cb3] active:shadow-none",
        // Dark gray pill ("Learn more")
        secondary:
          "border border-[#333338] bg-[#222226] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-[#2d2d33] active:bg-[#1a1a1c] active:shadow-none",
        ghost: "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
        // Light surfaces (white cards)
        outline:
          "border border-neutral-200 bg-white text-neutral-900 shadow-xs hover:bg-neutral-50 active:bg-neutral-100",
        destructive: "bg-red-600 hover:bg-red-700 active:bg-red-800",
      },
      size: {
        default: "px-6 py-3.5 text-base",
        sm: "px-4 py-2 text-sm",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...(asChild ? {} : { type: props.type ?? "button" })}
      {...props}
    />
  );
}

export { Button, buttonVariants };
