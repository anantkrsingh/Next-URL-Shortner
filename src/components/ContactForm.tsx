"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { useSendContactMessage } from "@/hooks/useContact";
import { removalLimits, removalReasons } from "@/lib/removalRequest";
import { useState, type FormEvent } from "react";

const fieldClass = "w-full light-input px-4 py-2.5 disabled:opacity-60";
const labelClass = "mb-1 block text-sm font-semibold text-gray-800";

export default function ContactForm({ mode = "contact" }: { mode?: "contact" | "url-removal" }) {
  const isRemoval = mode === "url-removal";
  const [success, setSuccess] = useState(false);
  const sendMessage = useSendContactMessage();
  const loading = sendMessage.isPending;
  const error = sendMessage.error instanceof Error ? sendMessage.error.message : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "");
    const name = get("name");
    const email = get("email");
    const message = get("message");
    setSuccess(false);

    try {
      await sendMessage.mutateAsync(isRemoval
        ? { name, email, requestType: "url-removal", shortUrl: get("shortUrl"), reason: get("reason"), message }
        : { name, email, subject: get("subject"), message });
      form.reset();
      setSuccess(true);
    } catch {
      // The form shows the mutation error and keeps the visitor's input.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" aria-busy={loading}>
      {isRemoval && (
        <div>
          <label htmlFor="short-url" className={labelClass}>Short URL</label>
          <input id="short-url" name="shortUrl" type="url" required maxLength={removalLimits.url} placeholder="https://tinyur.in/example" autoCapitalize="none" spellCheck={false} disabled={loading} className={fieldClass} />
        </div>
      )}
      <div>
        <label htmlFor="name" className={labelClass}>Your name</label>
        <input id="name" name="name" type="text" required maxLength={120} autoComplete="name" disabled={loading} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>Email address</label>
        <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" disabled={loading} className={fieldClass} />
      </div>
      {isRemoval ? (
        <div>
          <label htmlFor="reason" className={labelClass}>Reason for removal</label>
          <select id="reason" name="reason" required defaultValue="" disabled={loading} className={fieldClass}>
            <option value="" disabled>Select a reason</option>
            {Object.entries(removalReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      ) : (
        <div>
          <label htmlFor="subject" className={labelClass}>Subject</label>
          <input id="subject" name="subject" type="text" required maxLength={200} disabled={loading} className={fieldClass} />
        </div>
      )}
      <div>
        <label htmlFor="message" className={labelClass}>{isRemoval ? "Why should we review this link?" : "Message"}</label>
        <textarea id="message" name="message" required maxLength={isRemoval ? removalLimits.details : 5000} rows={5} disabled={loading} className={fieldClass} />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      {success && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800">
          {isRemoval ? "Request received. We’ll review the link before taking any action." : "Thanks, your message was sent. We typically reply within 1–2 business days."}
        </p>
      )}

      <button type="submit" disabled={loading} className="glass-btn w-fit px-6 py-2.5 font-semibold disabled:opacity-60">
        <PendingAction pending={loading} label={isRemoval ? "Submitting…" : "Sending…"}>
          {isRemoval ? "Submit removal request" : "Send message"}
        </PendingAction>
      </button>
    </form>
  );
}
