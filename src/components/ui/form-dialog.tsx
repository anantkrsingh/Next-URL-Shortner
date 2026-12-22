"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import Dialog from "@mui/material/Dialog";
import { FiX } from "react-icons/fi";

/**
 * Modal shell for create/edit flows: title, scrollable body and a sticky footer.
 * With onSubmit the body is a <form>, so footer submit buttons work and Enter submits.
 */
export default function FormDialog({
  open,
  onClose,
  title,
  subtitle,
  busy = false,
  onSubmit,
  footer,
  maxWidth = "sm",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  busy?: boolean;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  footer?: ReactNode;
  maxWidth?: "xs" | "sm" | "md";
  children: ReactNode;
}) {
  const titleId = useId();
  const bodyClass = "flex min-h-0 flex-1 flex-col text-sm text-neutral-900";
  const content = (
    <>
      <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <h2 id={titleId} className="text-xl font-bold leading-7">
            {title}
          </h2>
          {subtitle && <div className="mt-1 text-neutral-600">{subtitle}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="-mr-1.5 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
        >
          <FiX className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      {footer && (
        <div className="flex flex-col-reverse gap-2 border-t border-neutral-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      maxWidth={maxWidth}
      fullWidth
      aria-labelledby={titleId}
      slotProps={{
        paper: { sx: { borderRadius: "16px", m: 2, width: "calc(100% - 32px)", fontFamily: "inherit" } },
        backdrop: { sx: { bgcolor: "rgba(10, 10, 12, 0.45)", backdropFilter: "blur(2px)" } },
      }}
    >
      {onSubmit ? (
        <form onSubmit={onSubmit} className={bodyClass}>
          {content}
        </form>
      ) : (
        <div className={bodyClass}>{content}</div>
      )}
    </Dialog>
  );
}
