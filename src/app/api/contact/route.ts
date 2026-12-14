import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRemovalRequest } from "@/lib/removalRequest";
import { sendContactNotification } from "@/lib/contactNotification";

// Accept a single bare mailbox, never a display name or a list of reply addresses.
const EMAIL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function trimField(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const name = trimField(body.name, 120);
    const email = trimField(body.email, 254).toLowerCase();
    const removal = body.requestType === "url-removal" ? getRemovalRequest(body) : null;
    if (removal && "error" in removal) {
      return NextResponse.json({ error: removal.error }, { status: 400 });
    }
    const subject = removal?.subject ?? trimField(body.subject, 200);
    const message = removal?.message ?? trimField(body.message, 5000);

    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: "Name, email, subject, and message are required." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const contact = await prisma.contact.create({
      data: { name, email, subject, message },
    });

    // Saving is the source of truth. Delivery failures only affect the alert.
    await sendContactNotification(contact, removal !== null);

    return NextResponse.json(
      { ok: true, id: contact.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving contact message:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { error: "Could not send your message. Please try again." },
      { status: 500 }
    );
  }
}
