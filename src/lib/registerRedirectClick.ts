import { redirectTarget, type RedirectableUrl } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";

/** Counts the click and returns the URL to redirect the visitor to. */
export async function registerRedirectClick(url: RedirectableUrl, headers: Headers): Promise<string> {
  // Await the atomic count update before redirecting. Detailed analytics can
  // still run separately, and a tracking failure must not break a valid link.
  try {
    await prisma.url.update({
      where: { id: url.id },
      data: { clicks: { increment: 1 } },
    });
  } catch (error) {
    console.error("Failed to update short-link click count", error);
  }
  return redirectTarget(url, headers);
}
