import { appendFile } from "node:fs/promises";
import nodemailer, { type Transporter } from "nodemailer";
import { getAppUrl } from "@/lib/auth";

let smtp: Transporter | null = null;

function smtpTransport() {
  if (smtp) return smtp;
  const port = Number(process.env.SMTP_PORT || 587);
  smtp = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // 465 uses implicit TLS; other ports must upgrade with STARTTLS.
    secure: port === 465,
    requireTLS: port !== 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return smtp;
}

export async function sendShareMail(to: string, subject: string, text: string) {
  const message = JSON.stringify({ to, subject, text });
  if (process.env.TINYUR_MAIL_MODE === "local") {
    if (
      process.env.NODE_ENV !== "development" ||
      !["localhost", "127.0.0.1"].includes(new URL(getAppUrl()).hostname)
    ) {
      throw new Error("Local mail is only available on a development server.");
    }
    await appendFile(".next/share-outbox.jsonl", message + "\n", { mode: 0o600 });
    return;
  }

  // Links in these emails must point at the real, HTTPS site.
  if (new URL(getAppUrl()).protocol !== "https:") {
    throw new Error("Email delivery is not configured.");
  }

  if (process.env.SMTP_HOST) {
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    if (!from) throw new Error("Email delivery is not configured.");
    try {
      await smtpTransport().sendMail({ from, to, subject, text });
    } catch (error) {
      console.error("SMTP delivery failed:", (error as Error).message);
      throw new Error("Email delivery failed.");
    }
    return;
  }

  // Fallback: a custom HTTPS relay that accepts { to, subject, text }.
  const url = process.env.TINYUR_MAIL_URL;
  const token = process.env.TINYUR_MAIL_TOKEN;
  if (!url || new URL(url).protocol !== "https:" || !token) {
    throw new Error("Email delivery is not configured.");
  }
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: message,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Email delivery failed.");
}
