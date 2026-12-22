import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { activeShares } from "@/lib/shareAccess";
import { sharePath } from "@/lib/sharing";
import VerifyShare from "@/components/account/VerifyShare";

export const dynamic = "force-dynamic";

export default async function SharedWithMe() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.emailVerified)
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-900">
        <VerifyShare email={user.email} />
      </section>
    );
  const shares = await activeShares({ email: user.email });
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-900 sm:p-8">
      <h2 className="text-xl font-bold">Shared with me</h2>
      {!shares.length ? (
        <p className="mt-2 text-sm text-neutral-600">
          No links are currently shared with this email address.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-neutral-200">
          {shares.map((g) => (
            <li key={g.id} className="py-4">
              <a
                className="break-all font-semibold text-[#1f4cdb] hover:underline"
                href={sharePath(g.id)}
              >
                {g.shortUrl}
              </a>
              {g.expiresAt && (
                <p className="mt-1 text-sm text-neutral-600">Expires {g.expiresAt.toUTCString()}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
