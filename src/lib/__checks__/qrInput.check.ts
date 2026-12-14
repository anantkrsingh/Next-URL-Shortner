// Run: npx tsx src/lib/__checks__/qrInput.check.ts
import assert from "node:assert/strict";
import { parseQrInput } from "../qrInput";
import { isReservedLinkSegment } from "../reservedLinkSegments";

assert.deepEqual(parseQrInput("  नमस्ते 🌱\nTinyUR  "), { kind: "text", value: "  नमस्ते 🌱\nTinyUR  " });
assert.deepEqual(parseQrInput("short.link is just part of this note"), {
  kind: "text", value: "short.link is just part of this note",
});
assert.deepEqual(parseQrInput(" https://example.com/registration?from=poster "), {
  kind: "url", value: "https://example.com/registration?from=poster",
});
assert.deepEqual(parseQrInput("example.com/registration"), {
  kind: "url", value: "https://example.com/registration",
});
assert.deepEqual(parseQrInput("//example.com/registration"), {
  kind: "url", value: "https://example.com/registration",
});
for (const input of [" ", "https:/example.com", "https://", "https://example.com/with spaces", "https://user:secret@example.com", "ftp://example.com", "🌱".repeat(301)]) {
  assert.equal(parseQrInput(input).kind, "error", input);
}
assert.equal(parseQrInput("🌱".repeat(300)).kind, "text");
assert.ok(isReservedLinkSegment("TeXt-To-Qr"));
console.log("QR input checks passed");
