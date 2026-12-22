import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { activeShares, partnerReport } from "@/lib/shareAccess";
import { metricNames, metrics, shareId } from "@/lib/sharing";
import VerifyShare, { SwitchAccount } from "@/components/account/VerifyShare";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shared analytics | TinyUR", robots: { index: false, follow: false } };

export default async function SharedAnalytics({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const id = shareId((await params).id);
  const user = await getCurrentUser();
  if (!user) redirect(id ? "/login?share=" + id : "/login");
  const [grant] = id ? await activeShares({ id }) : [];
  const preview = (await searchParams).preview === "1" && user.id === grant?.ownerId;
  const matches = user.email === grant?.email;
  const authorized = grant && (preview || (matches && user.emailVerified));
  const report = authorized ? await partnerReport(grant) : null;

  return (
    <main id="main-content" className="min-h-svh bg-neutral-50 px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-4xl space-y-5">
        <a
          href={preview ? "/account/campaigns" : "/account/shared"}
          className="inline-block font-semibold text-[#1f4cdb] hover:underline"
        >
          {preview ? "Back to campaigns" : "Shared with me"}
        </a>
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-8">
          {!grant ? (
            <h1 className="text-lg font-bold">This invitation has expired or is no longer available.</h1>
          ) : !matches && !preview ? (
            <>
              <h1 className="text-xl font-bold">Switch accounts to view this link</h1>
              <p className="break-words">
                You are signed in as {user.email}. Sign in with the email that received this invitation.
              </p>
              <SwitchAccount id={id} />
            </>
          ) : !report ? (
            <VerifyShare email={user.email} id={id} />
          ) : (
            <>
              {preview && <p className="text-sm font-semibold text-[#1f4cdb]">Partner preview</p>}
              <h1 className="break-all text-lg font-bold sm:text-xl">{grant.shortUrl}</h1>
              <p className="text-sm text-neutral-600">
                All recorded visits for this link in its current campaign. Dates are in UTC.
              </p>
              {Object.keys(report).length === 0 && (
                <p>There are no connected metrics available right now.</p>
              )}
              <div className="grid gap-6 sm:grid-cols-2">
                {metrics.map((metric) => {
                  const value = report[metric];
                  if (value === undefined) return null;
                  const peak = Array.isArray(value)
                    ? value.reduce((max, item) => Math.max(max, item.count), 1)
                    : 1;
                  return (
                    <section key={metric} className="min-w-0 border-t border-neutral-200 pt-4">
                      <h2 className="font-semibold">{metricNames[metric]}</h2>
                      {Array.isArray(value) ? (
                        value.length ? (
                          <dl
                            className="mt-2 max-h-72 space-y-2 overflow-y-auto text-sm tabular-nums"
                            tabIndex={0}
                            aria-label={metricNames[metric]}
                          >
                            {value.map((item) => (
                              <div key={item.label} className="flex items-center justify-between gap-3">
                                <dt className="break-all">{item.label}</dt>
                                <dd className="flex flex-1 items-center gap-2 font-semibold">
                                  {metric === "timeline" && (
                                    <span
                                      aria-hidden="true"
                                      className="h-2 rounded-sm bg-[#2c5ff6]"
                                      style={{ width: (item.count / peak) * 100 + "%" }}
                                    />
                                  )}
                                  <span className="ml-auto">{item.count.toLocaleString("en-US")}</span>
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : (
                          <p className="mt-2 text-neutral-600">No recorded visits yet.</p>
                        )
                      ) : value === null ? (
                        <p className="mt-2 text-neutral-600">No eligible clicks yet.</p>
                      ) : (
                        <p className="mt-2 text-3xl font-bold">{value.toLocaleString("en-US")}</p>
                      )}
                    </section>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
