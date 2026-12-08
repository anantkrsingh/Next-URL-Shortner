import type { ReactNode } from "react";

export function ProgressIndicator({ label, size = 16 }: { label: string; size?: number }) {
  return (
    <span role="status" className="inline-flex items-center align-middle">
      <span
        aria-hidden="true"
        className="inline-block rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
        style={{ width: size, height: size }}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PendingAction({
  pending,
  label,
  children,
}: {
  pending: boolean;
  label: string;
  children: ReactNode;
}) {
  return (
    <span className="relative inline-flex items-center gap-2">
      <span className={pending ? "invisible inline-flex items-center gap-2" : "inline-flex items-center gap-2"}>
        {children}
      </span>
      {pending && (
        <span className="absolute inset-0 flex items-center justify-center">
          <ProgressIndicator label={label} />
        </span>
      )}
    </span>
  );
}
