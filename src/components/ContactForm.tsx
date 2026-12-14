"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { useSendContactMessage } from "@/hooks/useContact";
import { countWords, removalLimits, removalReasons, reportLengthError } from "@/lib/removalRequest";
import { useState, type FormEvent } from "react";

const fieldClass = "w-full light-input px-4 py-2.5 disabled:opacity-60";
const helpClass = "mt-1 text-xs text-neutral-600";
const labelClass = "mb-1 block text-sm font-semibold text-gray-800";

export default function ContactForm({ mode = "contact" }: { mode?: "contact" | "url-removal" }) {
  const isRemoval = mode === "url-removal";
  const [success, setSuccess] = useState(false);
  const [reportName, setReportName] = useState("");
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState("");
  const sendMessage = useSendContactMessage();
  const loading = sendMessage.isPending;
  const error = validationError || (sendMessage.error instanceof Error ? sendMessage.error.message : "");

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
    const lengthError = isRemoval ? reportLengthError(name, message) : "";
    setValidationError(lengthError);
    if (lengthError) return;

    try {
      await sendMessage.mutateAsync(isRemoval
        ? { name, email, requestType: "url-removal", shortUrl: get("shortUrl"), reason: get("reason"), message }
        : { name, email, subject: get("subject"), message });
      form.reset();
      setReportName("");
      setDescription("");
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
          <input id="short-url" name="shortUrl" type="url" required maxLength={removalLimits.url} aria-describedby="short-url-limit" placeholder="https://tinyur.in/example" autoCapitalize="none" spellCheck={false} disabled={loading} className={fieldClass} />
          <p id="short-url-limit" className={helpClass}>One URL, up to {removalLimits.url.toLocaleString("en-US")} characters.</p>
        </div>
      )}
      <div>
        <label htmlFor="name" className={labelClass}>Your name</label>
        <input id="name" name="name" type="text" required maxLength={removalLimits.name} autoComplete="name" aria-describedby="name-limit" onChange={isRemoval ? (e) => { setReportName(e.target.value); setValidationError(""); } : undefined} disabled={loading} className={fieldClass} />
        <p id="name-limit" className={helpClass}>
          {isRemoval ? `${countWords(reportName)}/${removalLimits.nameWords} words · ` : ""}
          Up to {removalLimits.name} characters.
        </p>
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>Email address</label>
        <input id="email" name="email" type="email" required maxLength={removalLimits.email} autoComplete="email" aria-describedby="email-limit" disabled={loading} className={fieldClass} />
        <p id="email-limit" className={helpClass}>One email address, up to {removalLimits.email} characters.</p>
      </div>
      {isRemoval ? (
        <div>
          <label htmlFor="reason" className={labelClass}>Reason for reporting</label>
          <select id="reason" name="reason" required defaultValue="" disabled={loading} className={fieldClass}>
            <option value="" disabled>Select a reason</option>
            {Object.entries(removalReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      ) : (
        <div>
          <label htmlFor="subject" className={labelClass}>Subject</label>
          <input id="subject" name="subject" type="text" required maxLength={200} aria-describedby="subject-limit" disabled={loading} className={fieldClass} />
          <p id="subject-limit" className={helpClass}>Up to 200 characters.</p>
        </div>
      )}
      <div>
        <label htmlFor="message" className={labelClass}>{isRemoval ? "Description" : "Message"}</label>
        <textarea id="message" name="message" required maxLength={isRemoval ? removalLimits.details : 5000} rows={5} aria-describedby="message-limit" onChange={isRemoval ? (e) => { setDescription(e.target.value); setValidationError(""); } : undefined} disabled={loading} className={fieldClass} />
        <p id="message-limit" className={helpClass}>
          {isRemoval ? `${description.length}/${removalLimits.details} characters · ${countWords(description)}/${removalLimits.detailsWords} words` : "Up to 5,000 characters."}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>
      )}
      {success && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800">
          {isRemoval ? "Report received. We’ll review the link before taking any action." : "Thanks, your message was sent. We typically reply within 1–2 business days."}
        </p>
      )}

      <button type="submit" disabled={loading} className="glass-btn w-fit px-6 py-2.5 font-semibold disabled:opacity-60">
        <PendingAction pending={loading} label={isRemoval ? "Submitting…" : "Sending…"}>
          {isRemoval ? "Submit report" : "Send message"}
        </PendingAction>
      </button>
    </form>
  );
}
