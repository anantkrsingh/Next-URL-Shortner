import { notFound, redirect } from "next/navigation";
import { resolveRedirectViaPremium } from "@/lib/redirectProxy";

export const dynamic = "force-dynamic";

export default async function SmsPrefixRedirectPage({
  params,
}: {
  params: Promise<{ id: string; code: string }>;
}) {
  const { id: prefix, code } = await params;

  const result = await resolveRedirectViaPremium(
    `/${encodeURIComponent(prefix)}/${encodeURIComponent(code)}`
  );

  if (result?.location) {
    redirect(result.location);
  }

  notFound();
}
