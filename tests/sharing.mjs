import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export async function checkSharing({
  base,
  owner,
  other,
  free,
  password,
  one,
  two,
  url,
  plain,
  attributionId,
  db,
  request,
  campaign,
}) {
  assert.equal(process.env.TINYUR_MAIL_MODE, "local");
  const endpoint = (link) => "/api/campaigns/links/" + link.id + "/shares";
  async function call(cookie, path, status = 200, body, method = body ? "POST" : "GET") {
    const response = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path + " returned " + response.status);
    return response;
  }
  const session = (res) => res.headers.get("set-cookie").split(";")[0];
  const login = async (account) =>
    session(await call("", "/api/auth/login", 200, { email: account.email, password }));
  const own = await login(owner);
  const wrong = await login(other);
  const partner = await login(free);
  const management = await (await call(own, endpoint(one))).json();
  assert.equal(management.localDelivery, true, "Refusing to run without local mail delivery");
  await call("", endpoint(one), 401);
  await call(wrong, endpoint(one), 404);
  await call(own, endpoint(one), 400, { email: free.email, metrics: ["ipHash"] });
  await call(own, endpoint(one), 400, { email: free.email, metrics: [] });
  const invite = await (await call(own, endpoint(one), 201, { email: free.email.toUpperCase() })).json();
  const path = "/shared/analytics/" + invite.id;
  const inbox = () =>
    readFileSync(".next/share-outbox.jsonl", "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line))
      .filter((m) => m.to === free.email);
  assert.ok(
    inbox()
      .at(-1)
      .text.includes(base + path),
  );
  await call(own, endpoint(one), 409, { email: free.email });
  const anonymous = await call("", path, 307);
  assert.ok(anonymous.headers.get("location").endsWith("/login?share=" + invite.id));
  const read = async (cookie, route = path) => {
    const response = await call(cookie, route);
    // Next dev overrides Cache-Control and requires revalidation for each request.
    assert.match(response.headers.get("cache-control") || "", /no-store|no-cache, must-revalidate/);
    const text = await response.text();
    assert.ok(!text.includes(attributionId) && !text.includes("reg_1") && !text.includes("?lang=en"));
    return text;
  };
  const denied = await read(wrong, path + "?preview=1");
  assert.match(denied, /Switch accounts/);
  assert.ok(!denied.includes(url.hostname) && !denied.includes("Total clicks"));
  const unverified = await read(partner);
  assert.match(unverified, /Verify your email/);
  assert.ok(!unverified.includes(url.hostname));
  const verify = "/api/auth/verify-share";
  await call(partner, verify, 200, { action: "send" });
  await call(partner, verify, 429, { action: "send" });
  const code = inbox()
    .at(-1)
    .text.match(/\b\d{8}\b/)[0];
  await call(await login(free), verify, 400, { code });
  const verified = session(await call(partner, verify, 200, { code }));
  await call(partner, verify, 400, { code });
  const initial = await read(verified);
  assert.match(initial, /Total clicks<\/h2><p[^>]*>4<\/p>/);
  assert.ok(initial.includes(url.href) && initial.includes("Total clicks"));
  assert.ok(
    !initial.includes(plain.href) &&
      !initial.includes("Completed registrations") &&
      !initial.includes("Direct / unknown"),
  );
  assert.ok((await read(own, path + "?preview=1")).includes("Partner preview"));
  await call(verified, endpoint(one), 404);
  await call(verified, "/api/clicks/" + plain.pathname.slice(1), 404);
  await call(verified, "/api/analytics/urls/" + one.id, 403);
  await call(verified, "/api/campaigns/report?campaign=" + campaign.id, 403);
  await call(wrong, endpoint(one), 404, { id: invite.id, metrics: ["device"] }, "PATCH");
  const deviceShare = await (
    await call(own, endpoint(two), 201, { email: free.email, metrics: ["device"] })
  ).json();
  const devicePath = "/shared/analytics/" + deviceShare.id;
  const device = await read(verified, devicePath);
  assert.ok(
    device.includes(plain.href) &&
      device.includes("Device") &&
      !device.includes("Total clicks") &&
      !device.includes(url.hostname),
  );
  const list = await read(verified, "/account/shared");
  assert.ok(list.includes(path) && list.includes(devicePath));
  const update = (metrics, expiresAt = null) =>
    call(own, endpoint(one), 200, { id: invite.id, metrics, expiresAt }, "PATCH");
  await update(["timeline", "country", "device", "referrer", "registrations", "enquiries"]);
  const expanded = await read(verified);
  assert.match(expanded, /Completed registrations<\/h2><p[^>]*>2<\/p>/);
  assert.match(expanded, /Exhibitor enquiries<\/h2><p[^>]*>1<\/p>/);
  for (const label of [
    "Daily click trend",
    "Country",
    "Device",
    "Referrer",
    "Direct / unknown",
    "Completed registrations",
    "Exhibitor enquiries",
  ])
    assert.ok(expanded.includes(label), label);
  assert.ok(!expanded.includes("Total clicks"));
  const off = { ...campaign, registrations: false };
  await request("campaigns", owner.key, off);
  assert.ok(!(await read(verified)).includes("Completed registrations"));
  await call(own, endpoint(one), 400, { id: invite.id, metrics: ["registrations"] }, "PATCH");
  await request("campaigns", owner.key, campaign);
  await update(["clicks"], new Date(Date.now() + 60000).toISOString());
  await db.analyticsShare.update({
    where: { id: invite.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  assert.ok(!(await read(verified)).includes(url.hostname));
  assert.ok(!(await read(verified, "/account/shared")).includes(path));
  await update(["clicks"]);
  assert.ok((await read(verified)).includes(url.hostname));
  await call(own, endpoint(one), 200, { id: invite.id }, "DELETE");
  assert.ok(!(await read(verified)).includes(url.hostname));
  assert.ok((await read(verified, devicePath)).includes(plain.href));
  const moved = await request(
    "campaigns",
    owner.key,
    { name: "New assignment", registrations: false, enquiries: false },
    201,
  );
  await request("campaigns/links", owner.key, {
    id: two.id,
    campaignId: moved.id,
    originalUrl: base + "/pricing",
  });
  assert.ok(!(await read(verified, devicePath)).includes(plain.href));
  assert.equal(await db.analyticsShare.count({ where: { urlId: two.id } }), 0);
  console.log("Sharing checks passed with local mail only");
}
