const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const CONTACT_INBOX = "contact@tinyur.in";
const NOTIFICATION_TIMEOUT_MS = 4000;

type ContactRecord = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
};

export async function sendContactNotification(contact: ContactRecord, isLinkReport: boolean) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    console.warn("Contact email not configured; submission saved.", { contactId: contact.id });
    return;
  }

  const text = [
    isLinkReport ? "A link was reported for manual review." : "A visitor submitted the TinyUR contact form.",
    `Reference: ${contact.id}`,
    `Name: ${contact.name}`,
    `Email: ${contact.email}`,
    `Subject: ${contact.subject}`,
    "",
    contact.message,
    ...(isLinkReport ? ["", "Do not open a reported URL directly. Review it using your normal abuse-handling process."] : []),
  ].join("\n");

  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `tinyur-contact/${contact.id}`,
      },
      signal: AbortSignal.timeout(NOTIFICATION_TIMEOUT_MS),
      body: JSON.stringify({
        from,
        to: [CONTACT_INBOX],
        reply_to: contact.email,
        subject: isLinkReport ? "TinyUR: link abuse report" : "TinyUR: new contact message",
        text,
      }),
    });

    if (!response.ok) {
      console.error("Resend rejected the contact email; submission saved.", {
        contactId: contact.id,
        status: response.status,
      });
    }
  } catch (error) {
    // Do not log secrets, submitted addresses, content, or arbitrary provider responses.
    console.error("Contact email request failed; submission saved.", {
      contactId: contact.id,
      error: error instanceof Error ? error.name : "unknown",
    });
  }
}
