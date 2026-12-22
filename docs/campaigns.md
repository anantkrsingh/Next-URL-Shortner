# Campaign reporting and confirmed outcomes

Open **Account → Campaigns** on an active paid plan. The campaigns table shows 10 campaigns a page, newest first. Click a campaign to open its page (`/account/campaigns/<id>`, breadcrumb **Dashboard › Campaigns › name**) with its details, performance report, comparisons, breakdowns and links. Create a campaign. In **Add link**, use a new short link for every channel, exhibitor or placement you need to distinguish, even if they all lead to the same page. You can also select an existing owned link. For a new link you can choose the domain, an optional prefix and an optional alias (for example `go.example.com/expo/reg-poster`). Without a prefix, the alias follows the main shortener's rule (3–50 letters, numbers, hyphens or underscores, not a reserved site path) and must be unused. With a prefix, it is 2–30 characters and must be unique within that prefix. Leave it blank for a random code. Domain, prefix and alias can't be changed after the link is created.

A campaign can have an optional description (up to 500 characters, shown only to you) and a list of channels (up to 30, 50 characters each, duplicates ignored regardless of case). Channels you've used before are suggested; type a new name and press Enter to create one. When adding a link, the campaign's channels appear as quick picks under the Channel input, and a new channel typed on a link is added to the campaign's list.

The dashboard no longer has an outcome-tracking setting: new campaigns count clicks only. Campaigns that already track registrations or enquiries keep that setting when renamed. `POST /api/campaigns` still accepts optional `registrations` and `enquiries` booleans; leaving them out keeps the current values.

The campaign name becomes `utm_campaign`, the lowercase channel becomes `utm_source` (fallback `unknown`), and `utm_medium` is `qr` for a placement, otherwise the channel. These parameters and `tinyur_id` are reserved. Other parameters and fragments survive. Keep personal information out of labels and URLs.

**Download QR** encodes the displayed short URL. Editing the destination in Campaigns preserves the domain, prefix, alias and code. Changing the actual short path or removing a branded domain elsewhere can invalidate printed materials. Check the displayed URL for legacy links whose original custom host was never stored. QR visits include opens of shared copies and automated requests to that link. A scan that makes no request adds nothing.

## Registration server contract

1. Generate an API key in **Account → API** and store it in the registration server's secret store. Rotating a key invalidates the previous one. Never include it in a QR code, landing URL or client-side code.
2. Configure the receiving platform to read the opaque `tinyur_id` query parameter on landing. Store the 48 lowercase hexadecimal characters with the server-side registration or enquiry session. Carry that association across redirects, form steps, authentication and asynchronous confirmation. If multiple landings are possible, select one attribution ID per submission and retain it for retries. If missing, leave the submission unattributed.
3. After the platform durably confirms an outcome, send the event from its backend over HTTPS. Use a stable opaque event ID unique across both outcomes for this TinyUR account. Allowed characters are letters, digits, underscore and hyphen, up to 128 characters. Send exactly these three fields, without names, email addresses, IPs or user profiles.
4. In **Tracking**, enable each outcome only when its callback is configured. This is the organizer's declaration of readiness. TinyUR cannot verify external delivery automatically. Test the round trip before publishing.

```http
POST /api/conversions HTTP/1.1
Authorization: Bearer <organizer-api-key>
Content-Type: application/json

{"attributionId":"0123456789abcdef0123456789abcdef0123456789abcdef","type":"registration","externalEventId":"reg_0001"}
```

```json
{"attributionId":"0123456789abcdef0123456789abcdef0123456789abcdef","type":"enquiry","externalEventId":"enq_0001"}
```

Replace the example ID with the actual landing ID. A redirect never confirms an event.

| HTTP | Meaning |
| --- | --- |
| 201 | Recorded |
| 200 | Identical retry, already recorded |
| 400 | Malformed or unexpected fields |
| 401 / 403 | Missing or invalid API key / inactive paid plan |
| 404 | Unknown ID, different account or ineligible outcome |
| 409 | Same account and event ID used with a different click or outcome |
| 410 | Window expired |

Retry timeouts and 5xx responses with the same payload and backoff. A unique database index arbitrates concurrent retries. The window is strictly less than 30 × 24 hours from click to callback receipt, including retries. A new key for the same account can be used. Changing tracking settings affects future clicks only.

## Reading results

The inclusive UTC date range selects **clicks** (up to 366 days). A confirmation received later updates that click's cohort. Labels are captured on each click. Link rows use the stable URL ID with its current display path. Reassigning a link leaves its older events in their original campaign. No campaign is inferred from earlier totals or browser referrers. The existing paid click logging rules apply.

Each outcome count includes all distinct confirmed event IDs. Its rate divides the number of eligible clicks with at least one such outcome by all eligible clicks in that row. Eligibility requires a recorded click with the outcome enabled and an attribution ID issued. Two registrations from one of three eligible clicks yield two registrations and a 33.33% rate. A dash indicates no denominator. Use **Refresh** after callbacks.

## Partner analytics

In **Campaign links → Share analytics**, enter a single partner email. Total clicks is the only default. Choose any nonempty set of metrics and send. Use **Preview** to see the saved grant, **Edit access** to change it (or **Renew access** to reopen an expired grant), or **Revoke** to remove it. Moving a link to a different campaign revokes its grants. Destination edits keep them.

Use the **Disable** action on a campaign's row in the campaigns table to pause every link in it, or **Disable** on a single link row to pause just that link. A disabled link shows a "This link is disabled" page instead of redirecting and records no clicks; the API redirect and unshorten endpoints return 410. Enabling restores it unchanged. **Delete** removes the campaign but keeps its links as regular short links, so printed QR codes keep working (links of a disabled campaign stay disabled). Deleting revokes partner access to those links and removes the campaign report.

An invitation points to a single report at `/shared/analytics/<grant-id>`. The address is a locator only. Partners sign in or create a free account with the exact invited email (trimmed and lowercased). A verified Google email is accepted when it matches the signed-in account. Password sign-ins need an eight-digit code from that inbox once per session. A code works only for the session that requested it, for ten minutes and up to five attempts. Requesting a replacement requires a one-minute wait.

**Account → Shared with me** lists current grants. Reports use all recorded clicks for that link in its current campaign. Owners can enable registrations or enquiries only when the corresponding campaign setting is on and an API key exists. Disconnecting tracking suppresses that metric, including in saved grants. Shared outcomes are counts only. The daily trend lists UTC days with recorded clicks. Each breakdown can reveal the total by addition. Server-rendered pages check access on each request. Permission changes cannot remove data already seen or saved by a recipient.

### Mail configuration

Invitations and verification codes are sent by SMTP. Set `SMTP_HOST`, `SMTP_PORT` (587 for STARTTLS, 465 for implicit TLS), `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (for example `TinyUR <no-reply@tinyur.in>`), plus a canonical HTTPS `NEXT_PUBLIC_APP_URL`. Leave `TINYUR_MAIL_MODE` unset for real delivery. Plain-text connections are refused. If `SMTP_HOST` is unset, a custom HTTPS relay can be used instead: set `TINYUR_MAIL_URL` and `TINYUR_MAIL_TOKEN`; it receives a POST with `Authorization: Bearer <token>` and JSON fields `to`, `subject` and `text`, and must return 2xx within 10 seconds.

For the local setup below, set `TINYUR_MAIL_MODE=local` in both shells. This mode requires development and a loopback app URL. Invitations and verification messages go to the private development file `.next/share-outbox.jsonl` instead of the network. It contains temporary codes. Keep it out of source control and shared logs.

## Deployment

Use the existing MongoDB replica set, API keys, subscription checks, `DATABASE_URL`, `AUTH_SECRET` and `NEXT_PUBLIC_APP_URL`. Run `pnpm exec prisma generate` before building. The new fields on existing documents are optional. No backfill is needed.

Before accepting traffic, have the database operator apply the additive indexes below in the intended database. These commands use the names from Prisma. Preserve existing indexes, including the manually managed partial Google ID index. Do not reset or force-sync a shared database.

```js
db.campaigns.createIndex({userId: 1}, {name: "campaigns_userId_idx"})
db.click_events.createIndex({userId: 1, campaignId: 1, createdAt: 1}, {name: "click_events_userId_campaignId_createdAt_idx"})
db.click_events.createIndex({userId: 1, attributionId: 1}, {name: "click_events_userId_attributionId_idx"})
db.conversions.createIndex({clickId: 1}, {name: "conversions_clickId_idx"})
db.conversions.createIndex({userId: 1, externalEventId: 1}, {name: "conversions_userId_externalEventId_key", unique: true})
db.analytics_shares.createIndex({urlId: 1, email: 1}, {name: "analytics_shares_urlId_email_key", unique: true})
db.analytics_shares.createIndex({email: 1, expiresAt: 1}, {name: "analytics_shares_email_expiresAt_idx"})
```

## Isolated local rehearsal

Use PowerShell from the repository with Docker Desktop, Node 24, pnpm and the project dependencies installed. Use two terminals. The following temporary MongoDB instance binds only to loopback, uses memory-backed storage and mounts no host data. Skip container creation if the disposable test container is already running. Never substitute the shared database.

```powershell
docker run --rm -d --name tinyur-campaign-7b29 --tmpfs /data/db --tmpfs /data/configdb -p 127.0.0.1:37129:27017 mongo:7 --replSet tinyur7b29 --bind_ip_all
if ($LASTEXITCODE -ne 0) { throw "Container did not start" }
Start-Sleep 5
docker exec tinyur-campaign-7b29 mongosh --quiet --eval 'rs.initiate()'
```

Run this block in **both terminals**. It overrides the repository environment for this shell only.

```powershell
$env:DATABASE_URL='mongodb://127.0.0.1:37129/tinyur_test_7b29?replicaSet=tinyur7b29&directConnection=true'
$env:NEXT_PUBLIC_APP_URL='http://127.0.0.1:37130'
$env:AUTH_SECRET='tinyur-test-only-secret-7b29'
$env:TINYUR_MAIL_MODE='local'
$env:NEXT_TELEMETRY_DISABLED='1'
$env:pnpm_config_verify_deps_before_run='false'
docker exec tinyur-campaign-7b29 mongosh --quiet --eval 'const h=db.hello(); print(h.setName,h.isWritablePrimary)'
```

Confirm `tinyur7b29 true`. In terminal one, for this fresh disposable database only, run the following. Skip this block if the isolated app is already running.

```powershell
pnpm exec prisma generate
pnpm exec prisma db push --skip-generate
pnpm exec next dev --webpack -H 127.0.0.1 -p 37130
```

In terminal two, run `pnpm exec node tests/campaigns.mjs`. It checks the database URL and replica-set name, creates fresh local test accounts, exercises redirects without following them, and prints an organizer login. No test data is deleted. For browser rehearsal, block third-party network requests to keep existing site analytics offline.

1. Sign in at http://127.0.0.1:37130/login with the printed credentials. Open **Account → Campaigns**. The automated fixture has four recorded visits, two registrations and one enquiry. Compare channels, partners, placements and links. The example branded host uses the reserved .test domain and has no live DNS.
2. Generate a key under **Account → API** for this disposable account. In **New campaign**, enter the event name for the demo, e.g. Convergence India 2027. Enable both outcomes for this simulated callback exercise.
3. Use **Add link** three times with `http://127.0.0.1:37130/pricing?lang=en#tickets`. Try WhatsApp, Email with a sample partner, and Print with a sample exhibitor, placement Hall 1 entrance and prefix expo. Leave the domain at its local default. Download the Print QR. Open the three local short links and copy the Print landing page's `tinyur_id`.
4. Simulate two confirmed events in terminal two. Repeat the first POST to verify deduplication.

```powershell
$key = Read-Host 'Local test key'
$id = Read-Host 'Landing tinyur_id'
$headers = @{ Authorization = "Bearer $key" }
$endpoint = 'http://127.0.0.1:37130/api/conversions'
$reg = @{ attributionId=$id; type='registration'; externalEventId='reg_0001' } | ConvertTo-Json
$enq = @{ attributionId=$id; type='enquiry'; externalEventId='enq_0001' } | ConvertTo-Json
Invoke-RestMethod $endpoint -Method Post -Headers $headers -ContentType application/json -Body $reg
Invoke-RestMethod $endpoint -Method Post -Headers $headers -ContentType application/json -Body $enq
Invoke-RestMethod $endpoint -Method Post -Headers $headers -ContentType application/json -Body $reg
```

5. Refresh the report. The Print row should have one registration and one enquiry. Edit the Print destination, reopen the same short URL and refresh. Both outcomes should remain, with the rate reflecting the additional eligible visit.
6. Use **Share analytics** on a local link and invite a new address such as `partner-01@example.test`. Leave only total clicks selected. Open **Preview**. In terminal two, run `Get-Content .next/share-outbox.jsonl -Tail 1 | ConvertFrom-Json | Select-Object -ExpandProperty text`. Open the invitation URL in a private window, create the invited account and click **Send verification code**. Repeat the outbox command for the code. Verify and check **Shared with me**. Edit permissions in the owner window, reload the partner view, then revoke and reload again.
7. Stop the development server with Ctrl+C. When finished with all temporary test records, `docker stop tinyur-campaign-7b29` discards only this disposable container and its memory-backed storage.

This is a generic callback exercise. No event organizer or GA4 connection is required.
