"use client";

import { useId, type ReactNode } from "react";
import Dialog from "@mui/material/Dialog";
import { FiAlertTriangle, FiTrash2 } from "react-icons/fi";
import { Button } from "@/components/ui/button";

export type ConfirmOptions = {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  /** danger: irreversible (red). warning: reversible but disruptive (amber). */
  tone?: "danger" | "warning";
  onConfirm: () => void;
};

/**
 * Confirmation dialog. Keep `options` set while closing so the content stays during the exit
 * animation; toggle `open` instead. Stays open while `pending` so failures can be retried.
 */
export default function ConfirmDialog({
  open,
  options,
  pending = false,
  onClose,
}: {
  open: boolean;
  options: ConfirmOptions | null;
  pending?: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const bodyId = useId();
  const danger = options?.tone === "danger";
  const Icon = danger ? FiTrash2 : FiAlertTriangle;

  return (
    <Dialog
      open={open && !!options}
      onClose={pending ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      slotProps={{
        paper: { sx: { borderRadius: "16px", m: 2, width: "calc(100% - 32px)", fontFamily: "inherit" } },
        backdrop: { sx: { bgcolor: "rgba(10, 10, 12, 0.45)", backdropFilter: "blur(2px)" } },
      }}
    >
      {options && (
        <div className="p-5 text-sm text-neutral-900 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden
              className={
                "grid size-10 shrink-0 place-items-center rounded-full " +
                (danger ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600")
              }
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 id={titleId} className="break-words text-base font-semibold leading-6">
                {options.title}
              </h2>
              <div id={bodyId} className="mt-1.5 space-y-2 leading-5 text-neutral-600">
                {options.body}
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button size="sm" variant="outline" disabled={pending} onClick={onClose} autoFocus>
              Cancel
            </Button>
            <Button
              size="sm"
              variant={danger ? "destructive" : "default"}
              disabled={pending}
              onClick={options.onConfirm}
            >
              {pending ? (options.pendingLabel ?? "Working…") : options.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
