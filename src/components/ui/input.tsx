import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-base text-neutral-900 shadow-xs transition-[color,box-shadow,border-color] outline-none placeholder:text-neutral-400 focus-visible:border-[#2c5ff6] focus-visible:ring-[3px] focus-visible:ring-[#2c5ff6]/20 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-red-500 aria-invalid:ring-red-500/20 sm:text-sm",
        className
      )}
      {...props}
    />
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("text-sm font-medium leading-none text-neutral-800 select-none", className)}
      {...props}
    />
  );
}

export { Input, Label };
