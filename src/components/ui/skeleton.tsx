import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A placeholder shape for content that is still loading. Renders a block-level span so it is
 * valid inside headings, paragraphs and table cells. Decorative: put loading text for screen
 * readers on a surrounding <SkeletonGroup> or a separate status element.
 */
export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn("block rounded-md bg-neutral-200/80 motion-safe:animate-pulse", className)}
      {...props}
    />
  );
}

/** Wraps a skeleton layout and announces it once to assistive technology. */
export function SkeletonGroup({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Screen-reader-only loading message, for skeletons that must live inside tables. */
export function LoadingStatus({ label }: { label: string }) {
  return (
    <span role="status" className="sr-only">
      {label}
    </span>
  );
}
