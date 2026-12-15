import Link from "next/link";
import { campaignGuides, GuideArticle, guideMetadata, ShortenerWalkthrough } from "../campaign-guides";

export const metadata = guideMetadata(campaignGuides.whatsapp);

export default function WhatsAppCampaignGuide() {
  return (
    <GuideArticle guide={campaignGuides.whatsapp} related={campaignGuides.events}>
      <section aria-labelledby="one-offer">
        <h2 id="one-offer">Pick one offer and one action</h2>
        <p>Imagine a studio offering a Saturday introductory class. Give the WhatsApp reminder a link such as <code>go.example.com/saturday-wa</code> and the email a separate one such as <code>go.example.com/saturday-email</code>. Both can point to the same public booking page.</p>
        <p>Use readable paths on a domain you own. Leave personal details, order numbers, and phone numbers out of shared URLs.</p>
      </section>
      <section aria-labelledby="campaign-tags">
        <h2 id="campaign-tags">Add tags before you shorten</h2>
        <p>On the two destination URLs, use the same campaign name, such as <code>utm_campaign=saturday-trial</code>. Give WhatsApp <code>utm_source=whatsapp&amp;utm_medium=messaging</code> and give email <code>utm_source=newsletter&amp;utm_medium=email</code>.</p>
        <p>Shorten the two tagged destinations and record which link belongs in which message. See the <Link href="/blogs/utm-parameters-guide">UTM guide</Link> for more examples.</p>
      </section>
      <section aria-labelledby="whatsapp-walkthrough">
        <h2 id="whatsapp-walkthrough">Create the WhatsApp link in TinyUR</h2>
        <p>For the studio example, the full WhatsApp destination could look like this:</p>
        <p><code className="break-all">https://studio.example.com/book?utm_campaign=saturday-trial&amp;utm_source=whatsapp&amp;utm_medium=messaging</code></p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>Replace the example address with your public booking page, then paste the tagged URL into the <Link href="/">TinyUR shortener</Link>.</li>
          <li>Use an optional alias like <code>saturday-wa</code>. For email, shorten a separate destination with the email tags, rather than copying the WhatsApp link.</li>
          <li>Before sharing, open both links. Confirm they lead to the same booking form but keep their different source and medium tags.</li>
        </ol>
        <ShortenerWalkthrough />
      </section>
      <section aria-labelledby="phone-test">
        <h2 id="phone-test">Test the message on a phone</h2>
        <p>Send a test to a teammate first. Say what the link opens, then put it on its own line:</p>
        <blockquote className="rounded-2xl border border-blue-200 bg-white p-5">
          Our Saturday intro class is open for booking. See times and reserve a spot:
          <br /><code>https://go.example.com/saturday-wa</code>
        </blockquote>
        <p>Tap through and check the destination and any preview. Use your normal sending workflow and only message people who agreed to receive updates. TinyUR manages the links and counts clicks; it doesn’t send WhatsApp messages. See the <Link href="/blogs/short-links-for-social-media">channel guide</Link> for more on formatting and previews.</p>
      </section>
      <section aria-labelledby="clicks">
        <h2 id="clicks">Separate taps from results</h2>
        <p>Check clicks for each link in TinyUR. Compare completed bookings in your booking or analytics tool if it can report campaign tags. If one message reached a much larger list, compare clicks relative to its delivered audience where that count is available.</p>
        <p>Forwarded clicks still belong to the link that was shared. See the <Link href="/blogs/measuring-link-clicks">guide to measuring clicks</Link> before treating clicks as unique readers or purchases.</p>
      </section>
    </GuideArticle>
  );
}
