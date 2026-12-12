import { recordClickForUrl } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";

export async function registerRedirectClick(
  url: { id: string; userId?: string | null; prefix?: string | null },
  headers: Headers,
) {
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
  recordClickForUrl(url, headers);
}
