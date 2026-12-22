// Run only against the disposable replica set described in docs/campaigns.md.
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import client from "../generated/prisma/index.js";
import { checkSharing } from "./sharing.mjs";

const base = "http://127.0.0.1:37130";
assert.equal(
  process.env.DATABASE_URL,
  "mongodb://127.0.0.1:37129/tinyur_test_7b29?replicaSet=tinyur7b29&directConnection=true",
);
assert.equal(process.env.NEXT_PUBLIC_APP_URL, base);
const db = new client.PrismaClient();
const suffix = randomBytes(6).toString("hex");
const password = randomBytes(12).toString("hex");

async function account(name, paid = true) {
  const key = "tur_live_" + randomBytes(24).toString("hex");
  const email = name.toLowerCase() + suffix + "@example.test";
  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      apiKey: {
        create: { keyHash: createHash("sha256").update(key).digest("hex"), prefix: key.slice(0, 17) },
      },
      ...(paid && { subscription: { create: { plan: "pro" } } }),
    },
  });
  return { id: user.id, key, email };
}

async function request(path, key, body, status = 200) {
  const res = await fetch(base + "/api/" + path, {
    method: body ? "POST" : "GET",
    redirect: "manual",
    headers: { "Content-Type": "application/json", ...(key && { Authorization: "Bearer " + key }) },
    body: JSON.stringify(body),
  });
  const result = await res.text();
  assert.equal(res.status, status, path + " " + res.status + " " + result.slice(0, 250));
  return JSON.parse(result);
}
async function visit(path) {
  const res = await fetch(base + path, { redirect: "manual" });
  assert.equal(res.status, 307, path + " " + res.status);
  return new URL(res.headers.get("location"));
}

try {
  const hello = await db.$runCommandRaw({ hello: 1 });
  assert.equal(hello.setName, "tinyur7b29");
  assert.equal(hello.isWritablePrimary, true);
  const owner = await account("Organizer");
  const other = await account("Other");
  const free = await account("Free", false);
  const key = owner.key;
  await request("campaigns", free.key, undefined, 403);
  const config = { name: "Annual Expo", registrations: false, enquiries: false };
  const campaign = await request("campaigns", key, config, 201);
  const details = {
    campaignId: campaign.id,
    originalUrl: base + "/pricing?lang=en&lang=hi&utm_medium=bad#tickets",
    channel: "Print",
    partner: "Demo Exhibitor",
    placement: "Hall 1",
  };
  await request("campaigns/links", other.key, details, 400);
  const domain = await db.domain.create({
    data: {
      userId: owner.id,
      hostname: suffix + ".example.test",
      isRoot: false,
      verificationToken: suffix,
      verified: true,
      active: true,
    },
  });
  const one = await request(
    "campaigns/links",
    key,
    { ...details, domainId: domain.id, prefix: "Expo" },
    201,
  );
  const two = await request(
    "campaigns/links",
    key,
    { ...details, channel: "Email", placement: "" },
    201,
  );
  assert.notEqual(one.id, two.id);
  const links = (await request("campaigns", key)).links;
  const url = new URL(links.find((l) => l.id === one.id).shortUrl);
  assert.equal(url.hostname, domain.hostname);
  assert.ok(url.pathname.startsWith("/expo/"));
  const plain = new URL(links.find((l) => l.id === two.id).shortUrl);
  assert.equal(plain.origin, base);
  assert.equal((await visit(url.pathname)).searchParams.has("tinyur_id"), false);
  await request("campaigns", key, { ...config, id: campaign.id, registrations: true, enquiries: true });
  const landing = await visit(url.pathname);
  assert.deepEqual(landing.searchParams.getAll("lang"), ["en", "hi"]);
  assert.equal(landing.hash, "#tickets");
  assert.equal(landing.searchParams.get("utm_source"), "print");
  assert.equal(landing.searchParams.get("utm_medium"), "qr");
  assert.equal(landing.searchParams.get("utm_campaign"), config.name);
  const attributionId = landing.searchParams.get("tinyur_id");
  assert.match(attributionId, /^[a-f0-9]{48}$/);
  const second = await visit(plain.pathname);
  assert.notEqual(second.searchParams.get("tinyur_id"), attributionId);
  const event = { attributionId, type: "registration", externalEventId: "reg_1" };
  await request("conversions", null, event, 401);
  await request("conversions", free.key, event, 403);
  await request("conversions", other.key, event, 404);
  await request("conversions", key, { ...event, email: "unexpected" }, 400);
  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      fetch(base + "/api/conversions", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify(event),
      }).then((res) => res.status),
    ),
  );
  assert.deepEqual(results.sort(), [200, 200, 200, 200, 201]);
  await request("conversions", key, { ...event, type: "enquiry" }, 409);
  await request("conversions", key, { ...event, externalEventId: "reg_2" }, 201);
  await request("conversions", key, { ...event, type: "enquiry", externalEventId: "enq_1" }, 201);
  const expired = randomBytes(24).toString("hex");
  await db.clickEvent.create({
    data: {
      urlId: one.id,
      userId: owner.id,
      campaignId: campaign.id,
      attributionId: expired,
      registrations: true,
      createdAt: new Date(Date.now() - 31 * 86400000),
    },
  });
  await request(
    "conversions",
    key,
    { ...event, attributionId: expired, externalEventId: "expired" },
    410,
  );
  await request("campaigns/links", key, {
    ...details,
    id: one.id,
    channel: "Partner",
    originalUrl: base + "/pricing?new=1",
  });
  assert.equal((await request("campaigns", key)).links.find((l) => l.id === one.id).shortUrl, url.href);
  assert.equal((await visit(url.pathname)).searchParams.get("new"), "1");
  const today = new Date().toISOString().slice(0, 10);
  const reportPath = "campaigns/report?campaign=" + campaign.id + "&from=" + today + "&to=" + today;
  await request(reportPath, other.key, undefined, 404);
  const report = await request(reportPath, key);
  assert.equal(report.total.clicks, 4);
  assert.deepEqual(report.total.registrations, { eligible: 3, converted: 1, events: 2 });
  assert.deepEqual(report.total.enquiries, { eligible: 3, converted: 1, events: 1 });
  assert.equal(report.urlId.find((row) => row.name === one.id).clicks, 3);
  assert.equal(report.channel.find((row) => row.name === "Print").clicks, 2);
  assert.equal(report.placement.find((row) => row.name === "Hall 1").clicks, 3);
  assert.equal(report.referrers[0].name, "Direct / unknown");
  // Assign a pre-existing link and keep pre-assignment history out of the campaign.
  const otherCampaign = await request("campaigns", other.key, { ...config, enquiries: true }, 201);
  const old = await request("shorten", other.key, { url: details.originalUrl });
  const existing = (await request("campaigns", other.key)).links.find(
    (l) => l.shortUrl === old.shortUrl,
  );
  assert.ok(existing);
  await visit(new URL(old.shortUrl).pathname);
  await request("campaigns/links", key, { ...details, id: existing.id }, 400);
  await request("campaigns/links", other.key, {
    ...details,
    id: existing.id,
    campaignId: otherCampaign.id,
  });
  const assigned = await visit("/api/" + old.shortCode);
  const token = assigned.searchParams.get("tinyur_id");
  assert.ok(token);
  await request("conversions", other.key, { ...event, attributionId: token }, 404);
  const yesterday = new Date(Date.now() - 86400000);
  const date = yesterday.toISOString().slice(0, 10);
  await db.clickEvent.updateMany({
    where: { userId: other.id, attributionId: token },
    data: { createdAt: yesterday },
  });
  await request("conversions", other.key, { ...event, type: "enquiry", attributionId: token }, 201);
  const otherReport = "campaigns/report?campaign=" + otherCampaign.id;
  const cohort = await request(otherReport + "&from=" + date + "&to=" + date, other.key);
  assert.equal(cohort.total.clicks, 1);
  assert.equal(cohort.total.registrations.eligible, 0);
  assert.deepEqual(cohort.total.enquiries, { eligible: 1, converted: 1, events: 1 });
  assert.equal(
    (await request(otherReport + "&from=" + today + "&to=" + today, other.key)).total.clicks,
    0,
  );
  await request(otherReport + "&from=" + today + "&to=" + date, other.key, undefined, 400);
  if (process.env.TINYUR_MAIL_MODE === "local") {
    await checkSharing({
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
      campaign: { ...campaign, registrations: true, enquiries: true },
    });
  }
  console.log("Campaign checks passed. Local test account only:", owner.email, password);
} finally {
  await db.$disconnect();
}
