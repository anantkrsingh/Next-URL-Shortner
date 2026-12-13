export type QrInput =
  | { kind: "text" | "url"; value: string }
  | { kind: "error"; message: string };

// Leave room for error correction, also when the input includes multibyte text.
export const MAX_QR_TEXT_BYTES = 1200;
export const MAX_QR_INPUT_LENGTH = 8192;

const WEB_SCHEME = /^https?:/i;
const BARE_DOMAIN = /^(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+(?:[\p{L}]{2,63}|xn--[a-z0-9-]+)(?::\d+)?(?:[/?#][^\s]*)?$/iu;
const UNSUPPORTED_SCHEME = /^(?:[a-z][a-z\d+.-]*:\/\/|(?:mailto|tel|sms|data|javascript):)/i;
const INVALID_URL = "Enter a valid web address starting with https:// or http://.";

export function parseQrInput(input: string): QrInput {
  const trimmed = input.trim();
  if (!trimmed) return { kind: "error", message: "Enter some text or a web link." };
  if (input.length > MAX_QR_INPUT_LENGTH) {
    return { kind: "error", message: "This input is too long. Try a shorter link or less text." };
  }

  const looksLikeWebUrl = WEB_SCHEME.test(trimmed) || trimmed.startsWith("//") ||
    BARE_DOMAIN.test(trimmed);
  if (looksLikeWebUrl) {
    try {
      const candidate = WEB_SCHEME.test(trimmed)
        ? trimmed
        : trimmed.startsWith("//") ? `https:${trimmed}` : `https://${trimmed}`;
      if (!/^https?:\/\/[^/\\\s]/i.test(candidate) || /[\s\\]/.test(candidate)) throw new Error();
      const url = new URL(candidate);
      if (url.username || url.password) {
        return { kind: "error", message: "Links with a username or password can’t be shortened." };
      }
      return { kind: "url", value: candidate };
    } catch {
      return { kind: "error", message: INVALID_URL };
    }
  }

  if (!/\s/.test(trimmed) && UNSUPPORTED_SCHEME.test(trimmed)) {
    return { kind: "error", message: "Only HTTP and HTTPS links can be shortened." };
  }

  if (new TextEncoder().encode(input).length > MAX_QR_TEXT_BYTES) {
    return { kind: "error", message: "This text is too long for this QR code. Try shortening it." };
  }

  // Preserve intentional spaces and line breaks in text QR codes.
  return { kind: "text", value: input };
}
