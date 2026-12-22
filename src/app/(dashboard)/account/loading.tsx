import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";

const card = "rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8";

/** Shown inside the account shell while an account page loads on the server. */
export default function AccountLoading() {
  return (
    <SkeletonGroup label="Loading" className="space-y-6">
      <section className={card}>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-2 h-4 w-full max-w-md" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </section>
      <section className={card}>
        <Skeleton className="h-5 w-36" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-56 max-w-full" />
                <Skeleton className="h-3.5 w-80 max-w-full" />
              </div>
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </section>
    </SkeletonGroup>
  );
}
