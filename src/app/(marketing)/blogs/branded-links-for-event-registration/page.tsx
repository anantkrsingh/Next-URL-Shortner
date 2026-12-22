import Link from "next/link";
import { campaignGuides, GuideArticle, guideMetadata, ShortenerWalkthrough } from "../campaign-guides";

export const metadata = guideMetadata(campaignGuides.events);

export default function EventRegistrationGuide() {
  return (
    <GuideArticle guide={campaignGuides.events} related={campaignGuides.whatsapp}>
      <section aria-labelledby="three-links">
        <h2 id="three-links">Start with one form and three links</h2>
        <p>Say you’re organizing a maker fair. Keep your public registration form where it is, then create one short link on a subdomain you own for each place you promote it. These examples use a placeholder domain:</p>
        <ul className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
          <li><strong>Organizer email:</strong> <code>go.example.com/reg-email</code></li>
          <li><strong>Exhibitor invitations:</strong> <code>go.example.com/reg-exhibitors</code></li>
          <li><strong>Printed poster:</strong> <code>go.example.com/reg-poster</code></li>
        </ul>
      </section>
      <section aria-labelledby="tagging">
        <h2 id="tagging">Tag the destination before shortening</h2>
        <p>Keep the campaign name the same across all three destination URLs, such as <code>utm_campaign=maker-fair</code>. Give each placement its own source. For the organizer’s email, try <code>utm_source=organizer&amp;utm_medium=email</code>. For the poster, try <code>utm_source=venue-poster&amp;utm_medium=qr</code>.</p>
        <p>Add the tags to the full registration URL, then shorten it. For more examples, see the <Link href="/blogs/utm-parameters-guide">UTM guide</Link>.</p>
      </section>
      <section aria-labelledby="poster-walkthrough">
        <h2 id="poster-walkthrough">Build and proof one poster link</h2>
        <p>Start with a tagged destination like this example. Replace the domain with the actual public registration page before shortening:</p>
        <p><code className="break-all">https://events.example.com/register?utm_campaign=maker-fair&amp;utm_source=venue-poster&amp;utm_medium=qr</code></p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>Paste the full destination into the <Link href="/">TinyUR shortener</Link>. If you use a verified branded domain, select it and give the poster a recognizable alias such as <code>reg-poster</code>.</li>
          <li>Open the resulting short link on a phone. Confirm the registration page opens without requiring the organizer’s login and the destination keeps its campaign tags.</li>
          <li>Record the short link next to the print artwork filename. When you proof the QR, check that it scans to that exact short link.</li>
        </ol>
        <ShortenerWalkthrough />
      </section>
      <section aria-labelledby="print-test">
        <h2 id="print-test">Scan the final proof before you print</h2>
        <p>Download the QR code directly from the editable branded short link for the poster, not from the form URL. Pasting the branded link into the free Text to QR tool would wrap it in a new tinyur.in link. Scan the final artwork at its intended size and check that it opens the right form on a phone. Print the short link below the code for visitors who prefer to type it.</p>
        <p>If the form moves, update the short link’s destination, preserve its tags, and scan the same artwork again. See the <Link href="/blogs/qr-codes-vs-short-links">QR codes and short links guide</Link> for print tips.</p>
      </section>
      <section aria-labelledby="results">
        <h2 id="results">Read clicks and registrations separately</h2>
        <p>Use TinyUR to compare clicks on the three links. Count completed registrations in your ticketing or analytics tool if it records the campaign tags when people register. A forwarded email may still count under the original link: the numbers show which link was used, not who shared it last.</p>
        <p>Start with one upcoming event. If three links feel like too much, set up one for a partner invite and compare it with the next placement you add.</p>
      </section>
    </GuideArticle>
  );
}
