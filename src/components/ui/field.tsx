"use client";

import type { ReactNode } from "react";
import Tooltip from "@mui/material/Tooltip";
import { FiInfo } from "react-icons/fi";
import { cn } from "@/lib/utils";

/** An ⓘ button that explains a field on hover, keyboard focus or tap. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip
      title={<span className="block text-xs leading-5">{children}</span>}
      arrow
      placement="top"
      enterTouchDelay={0}
      leaveTouchDelay={5000}
      slotProps={{
        tooltip: {
          sx: { bgcolor: "#111827", fontFamily: "inherit", maxWidth: 280, px: 1.25, py: 1, borderRadius: "8px" },
        },
        arrow: { sx: { color: "#111827" } },
      }}
    >
      <button
        type="button"
        aria-label={"About " + label}
        className="inline-grid size-5 shrink-0 place-items-center rounded-full text-neutral-400 transition-colors hover:text-neutral-700 focus-visible:text-neutral-700 focus-visible:outline-2 focus-visible:outline-[#2c5ff6]"
      >
        <FiInfo className="size-3.5" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/**
 * Label row (red * when required, optional ⓘ tooltip) above a control, with an optional hint below.
 * The label gets id `${htmlFor}-label` so non-native controls can use aria-labelledby.
 */
export function Field({
  label,
  htmlFor,
  required = false,
  optional = false,
  info,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  /** Adds a muted "(optional)" after the label. */
  optional?: boolean;
  info?: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-center gap-1">
        <label id={htmlFor + "-label"} htmlFor={htmlFor} className="text-sm font-semibold text-neutral-800">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-red-600">
              *
            </span>
          )}
          {optional && <span className="ml-1 font-normal text-neutral-500">(optional)</span>}
        </label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </div>
      {children}
      {hint && <p className="mt-1 text-xs leading-5 text-neutral-500">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "block w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:border-[#2c5ff6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2c5ff6]/20 disabled:bg-neutral-100 read-only:bg-neutral-50";
