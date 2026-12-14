export const removalReasons = {
  abuse: "Phishing or scam",
  malware: "Malware or malicious website",
  spam: "Spam",
  privacy: "Personal information",
  copyright: "Copyright or trademark",
  owner: "I own this link and want it removed",
  other: "Other",
} as const;

export type RemovalReason = keyof typeof removalReasons;

export type ContactSubmission =
  | { name: string; email: string; subject: string; message: string }
  | { name: string; email: string; requestType: "url-removal"; shortUrl: string; reason: string; message: string };

export const removalLimits = { url: 2048, details: 2000 } as const;

export function getRemovalRequest(body: Record<string, unknown>) {
  const shortUrl = typeof body.shortUrl === "string" ? body.shortUrl.trim() : "";
  const details = typeof body.message === "string" ? body.message.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason : "";

  if (!shortUrl || shortUrl.length > removalLimits.url || !/^https?:\/\//i.test(shortUrl) || /\s/.test(shortUrl)) {
    return { error: "Enter the full short URL, including https:// or http://." } as const;
  }
  try {
    const parsed = new URL(shortUrl);
    if (parsed.username || parsed.password || !parsed.pathname.split("/").some(Boolean)) {
      return { error: "Enter a short link with a link code and without sign-in details." } as const;
    }
  } catch {
    return { error: "Enter a valid short URL." } as const;
  }
  if (!Object.prototype.hasOwnProperty.call(removalReasons, reason)) {
    return { error: "Select a reason for the report." } as const;
  }
  if (!details || details.length > removalLimits.details) {
    return { error: "Describe why the link should be reviewed, using 2,000 characters or fewer." } as const;
  }

  return {
    subject: "TinyUR link report",
    message: `Short URL: ${shortUrl}\nReason: ${removalReasons[reason as RemovalReason]}\n\n${details}`,
  } as const;
}
