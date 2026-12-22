// Seeds realistic-looking demo data for product screenshots.
// Runs ONLY against the disposable Docker replica set from docs/campaigns.md:
//
//   $env:DATABASE_URL='mongodb://127.0.0.1:37129/tinyur_test_7b29?replicaSet=tinyur7b29&directConnection=true'
//   pnpm exec node scripts/seed-demo.mjs
//
// All companies, people and domains are fictional. Re-running replaces the previous demo data.
// The output is deterministic (seeded random), so screenshots stay reproducible.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import client from "../generated/prisma/index.js";

const LOCAL_DB =
  "mongodb://127.0.0.1:37129/tinyur_test_7b29?replicaSet=tinyur7b29&directConnection=true";
assert.equal(
  process.env.DATABASE_URL,
  LOCAL_DB,
  "Refusing to seed anything but the disposable Docker database.",
);

const db = new client.PrismaClient();
const DAY = 86400000;
const NOW = new Date();
const PASSWORD = "TinyurDemo#2027";

// ---------- deterministic randomness ----------
let seed = 20270115;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (items) => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [value, w] of items) if ((r -= w) <= 0) return value;
  return items[items.length - 1][0];
};
const hex = (n) =>
  Array.from({ length: n }, () => Math.floor(rand() * 16).toString(16)).join(
    "",
  );
const code = (n = 7) => {
  const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    { length: n },
    () => abc[Math.floor(rand() * abc.length)],
  ).join("");
};
const daysAgo = (d) => new Date(NOW.getTime() - d * DAY);

// ---------- visitor profiles ----------
const GEO = [
  [{ country: "IN", region: "KA", city: "Bengaluru" }, 30],
  [{ country: "IN", region: "MH", city: "Mumbai" }, 16],
  [{ country: "IN", region: "DL", city: "New Delhi" }, 11],
  [{ country: "IN", region: "TG", city: "Hyderabad" }, 9],
  [{ country: "IN", region: "TN", city: "Chennai" }, 8],
  [{ country: "IN", region: "MH", city: "Pune" }, 7],
  [{ country: "IN", region: "GJ", city: "Ahmedabad" }, 4],
  [{ country: "IN", region: "WB", city: "Kolkata" }, 3],
  [{ country: "AE", region: "DU", city: "Dubai" }, 4],
  [{ country: "US", region: "CA", city: "San Jose" }, 3],
  [{ country: "GB", region: "ENG", city: "London" }, 2],
  [{ country: "SG", region: null, city: "Singapore" }, 2],
  [{ country: "DE", region: "BE", city: "Berlin" }, 1],
];
const DEVICE = [
  [{ deviceType: "mobile", os: "Android", browser: "Chrome" }, 46],
  [{ deviceType: "mobile", os: "iOS", browser: "Safari" }, 19],
  [{ deviceType: "mobile", os: "Android", browser: "other" }, 4],
  [{ deviceType: "desktop", os: "Windows", browser: "Chrome" }, 14],
  [{ deviceType: "desktop", os: "macOS", browser: "Chrome" }, 5],
  [{ deviceType: "desktop", os: "macOS", browser: "Safari" }, 3],
  [{ deviceType: "desktop", os: "Windows", browser: "Edge" }, 4],
  [{ deviceType: "desktop", os: "Linux", browser: "Firefox" }, 1],
  [{ deviceType: "tablet", os: "iOS", browser: "Safari" }, 2],
  [{ deviceType: "tablet", os: "Android", browser: "Chrome" }, 1],
  [{ deviceType: "bot", os: "other", browser: "other" }, 1],
];
// Messaging apps and QR scans usually send no referrer.
const REFERRERS = {
  whatsapp: [
    [null, 85],
    ["web.whatsapp.com", 15],
  ],
  email: [
    ["mail.google.com", 45],
    [null, 40],
    ["outlook.live.com", 15],
  ],
  instagram: [
    ["l.instagram.com", 80],
    [null, 20],
  ],
  linkedin: [
    ["www.linkedin.com", 75],
    ["lnkd.in", 15],
    [null, 10],
  ],
  print: [[null, 100]],
  partner: [
    [null, 45],
    ["www.google.com", 20],
    ["l.facebook.com", 10],
  ],
  sms: [[null, 100]],
  youtube: [
    ["www.youtube.com", 85],
    [null, 15],
  ],
  default: [
    [null, 35],
    ["www.google.com", 25],
    ["t.co", 10],
    ["l.facebook.com", 10],
    ["www.linkedin.com", 10],
    ["web.whatsapp.com", 10],
  ],
};
const HOURS = Array.from({ length: 24 }, (_, h) => [
  h,
  h < 6 ? 1 : h < 9 ? 4 : h < 13 ? 9 : h < 17 ? 8 : h < 22 ? 10 : 4,
]);
const visitorPool = Array.from({ length: 4200 }, () => hex(16));

/** Spreads `total` clicks over a window with a ramp toward `peakDay` and weekend dips. */
function timestamps(
  total,
  { fromDay, toDay, peakDay = toDay, spikes = [], weekendFactor = 0.75 },
) {
  const days = [];
  for (let d = fromDay; d >= toDay; d--) {
    const date = daysAgo(d);
    const progress = 1 - Math.abs(d - peakDay) / Math.max(1, fromDay - toDay);
    let w = 0.35 + progress * progress * 1.6;
    if ([0, 6].includes(date.getUTCDay())) w *= weekendFactor;
    if (spikes.includes(d)) w *= 2.6;
    days.push([d, w * (0.85 + rand() * 0.3)]);
  }
  return Array.from({ length: total }, () => {
    const d = pick(days);
    const base = daysAgo(d);
    base.setUTCHours(
      pick(HOURS) - 5,
      Math.floor(rand() * 60),
      Math.floor(rand() * 60),
      0,
    ); // IST-ish
    return base > NOW ? new Date(NOW.getTime() - rand() * 3600000) : base;
  }).sort((a, b) => a - b);
}

function visit(url, at, channel) {
  const geo = pick(GEO);
  const device = pick(DEVICE);
  return {
    urlId: url.id,
    userId: url.userId,
    prefix: url.prefix,
    ...geo,
    ...device,
    referrer: pick(REFERRERS[channel?.toLowerCase()] ?? REFERRERS.default),
    ipHash: visitorPool[Math.floor(rand() * visitorPool.length)],
    createdAt: at,
  };
}

async function insertMany(model, rows) {
  for (let i = 0; i < rows.length; i += 1000)
    await model.createMany({ data: rows.slice(i, i + 1000) });
}

// ---------- reset previous demo data ----------
const DEMO_EMAILS = [
  "aarav.mehta@sarovarexpo.com",
  "priya.nair@kaveritiles.co.in",
  "rhea.kapoor@lumenmedia.in",
];
async function reset() {
  const users = await db.user.findMany({
    where: { email: { in: DEMO_EMAILS } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (!ids.length) return;
  const clicks = await db.clickEvent.findMany({
    where: { userId: { in: ids } },
    select: { id: true },
  });
  await db.conversion.deleteMany({ where: { userId: { in: ids } } });
  await db.clickEvent.deleteMany({
    where: { id: { in: clicks.map((c) => c.id) } },
  });
  await db.analyticsShare.deleteMany({ where: { ownerId: { in: ids } } });
  await db.url.deleteMany({ where: { userId: { in: ids } } });
  await db.campaign.deleteMany({ where: { userId: { in: ids } } });
  await db.domain.deleteMany({ where: { userId: { in: ids } } });
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.billingDetails.deleteMany({ where: { userId: { in: ids } } });
  await db.subscription.deleteMany({ where: { userId: { in: ids } } });
  await db.apiKey.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
}

async function account({ name, email, createdDaysAgo, plan, cycle }) {
  const key = "tur_live_" + hex(48);
  return db.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(PASSWORD, 10),
      createdAt: daysAgo(createdDaysAgo),
      ...(plan !== "free" && {
        apiKey: {
          create: {
            keyHash: createHash("sha256").update(key).digest("hex"),
            prefix: key.slice(0, 17),
            createdAt: daysAgo(createdDaysAgo - 20),
            lastUsedAt: daysAgo(0.3),
          },
        },
      }),
      subscription: {
        create: {
          plan,
          billingCycle: cycle,
          status: "active",
          currentPeriodEnd: daysAgo(-260),
        },
      },
    },
  });
}

async function link(owner, fields) {
  return db.url.create({
    data: {
      userId: owner.id,
      shortCode: code(),
      customAlias: fields.alias ?? null,
      prefix: fields.prefix ?? null,
      domainId: fields.domainId ?? null,
      originalUrl: fields.to,
      campaignId: fields.campaign?.id ?? null,
      channel: fields.channel ?? null,
      partner: fields.partner ?? null,
      placement: fields.placement ?? null,
      disabledAt: fields.disabledAt ?? null,
      createdAt: daysAgo(fields.createdDaysAgo ?? 40),
    },
  });
}

/** Creates click events (and conversions for tracked campaigns), then syncs the link counter. */
async function traffic(owner, url, total, window, campaign, rates = {}) {
  const rows = timestamps(total, window).map((at) => {
    const row = visit(url, at, url.channel);
    if (!campaign) return row;
    const tracked = campaign.registrations || campaign.enquiries;
    return {
      ...row,
      campaignId: campaign.id,
      channel: url.channel,
      partner: url.partner,
      placement: url.placement,
      attributionId: tracked ? hex(48) : null,
      registrations: campaign.registrations,
      enquiries: campaign.enquiries,
    };
  });
  await insertMany(db.clickEvent, rows);
  await db.url.update({
    where: { id: url.id },
    data: { clicks: total + Math.floor(total * 0.04) },
  });
  if (!campaign || !(rates.registration || rates.enquiry)) return;

  const saved = await db.clickEvent.findMany({
    where: { urlId: url.id, deviceType: { not: "bot" } },
    select: { id: true, createdAt: true },
  });
  const conversions = [];
  for (const click of saved) {
    const after = (min) =>
      new Date(
        Math.min(NOW.getTime(), click.createdAt.getTime() + min * 60000),
      );
    if (campaign.registrations && rand() < (rates.registration ?? 0)) {
      conversions.push({
        userId: owner.id,
        clickId: click.id,
        type: "registration",
        externalEventId: "reg_" + hex(12),
        createdAt: after(3 + rand() * 40),
      });
    }
    if (campaign.enquiries && rand() < (rates.enquiry ?? 0)) {
      conversions.push({
        userId: owner.id,
        clickId: click.id,
        type: "enquiry",
        externalEventId: "enq_" + hex(12),
        createdAt: after(10 + rand() * 600),
      });
    }
  }
  await insertMany(db.conversion, conversions);
}

// ---------- seed ----------
try {
  const hello = await db.$runCommandRaw({ hello: 1 });
  assert.equal(hello.setName, "tinyur7b29");
  await reset();

  const aarav = await account({
    name: "Aarav Mehta",
    email: DEMO_EMAILS[0],
    createdDaysAgo: 283,
    plan: "bulk",
    cycle: "yearly",
  });

  await db.billingDetails.create({
    data: {
      userId: aarav.id,
      fullName: "Sarovar Events Pvt. Ltd.",
      email: "accounts@sarovarexpo.com",
      phone: "+91 80 4718 2290",
      addressLine1: "4th Floor, Prestige Meridian II",
      addressLine2: "MG Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
      isBusiness: true,
      gstNumber: "29ABCDE1234F1Z5",
    },
  });
  const order = (plan, cycle, amount, status, d) => ({
    userId: aarav.id,
    merchantOrderId:
      "TUR-" +
      daysAgo(d).toISOString().slice(0, 10).replaceAll("-", "") +
      "-" +
      hex(5).toUpperCase(),
    gateway: "dodo",
    dodoPaymentId: status === "completed" ? "pay_" + hex(20) : null,
    plan,
    billingCycle: cycle,
    amount,
    status,
    createdAt: daysAgo(d),
    billingName: "Sarovar Events Pvt. Ltd.",
    billingEmail: "accounts@sarovarexpo.com",
    isBusiness: true,
    gstNumber: "29ABCDE1234F1Z5",
  });
  await db.order.createMany({
    data: [
      order("pro", "monthly", 19900, "completed", 280),
      order("pro", "monthly", 19900, "completed", 250),
      order("pro", "monthly", 19900, "failed", 221),
      order("pro", "monthly", 19900, "completed", 220),
      order("bulk", "yearly", 574800, "completed", 105),
    ],
  });

  const domain = await db.domain.create({
    data: {
      userId: aarav.id,
      hostname: "go.sarovarexpo.com",
      isRoot: false,
      verificationToken: "tinyur-verify-" + hex(24),
      txtVerified: true,
      routingVerified: true,
      verified: true,
      active: true,
      lastCheckedAt: daysAgo(0.2),
      createdAt: daysAgo(170),
    },
  });

  // Created oldest-first so the flagship expo is the newest and opens by default.
  const diwali = await db.campaign.create({
    data: {
      userId: aarav.id,
      name: "Diwali Stall Offer 2026",
      description: "Festive discount on stall bookings. Ended after Diwali week.",
      registrations: false,
      enquiries: true,
      disabledAt: daysAgo(48),
    },
  });
  const dealers = await db.campaign.create({
    data: {
      userId: aarav.id,
      name: "Q1 Dealer Onboarding",
      description: "Brochure and pricing links for new dealers in Karnataka and Tamil Nadu.",
      registrations: false,
      enquiries: false,
    },
  });
  const meetup = await db.campaign.create({
    data: {
      userId: aarav.id,
      name: "Founders Meetup – Bengaluru",
      description: "Monthly evening meetup for construction-tech founders. RSVPs via the event page.",
      registrations: true,
      enquiries: false,
    },
  });
  const expo = await db.campaign.create({
    data: {
      userId: aarav.id,
      name: "Sarovar Build Expo 2027",
      description: "Visitor registrations and exhibitor enquiries for the three-day expo, Halls 1–3.",
      registrations: true,
      enquiries: true,
    },
  });

  // --- Campaign 1: flagship trade expo, conversion tracking on ---
  const expoTo = "https://www.sarovarexpo.com/build-expo-2027/register";
  const expoWindow = {
    fromDay: 58,
    toDay: 0,
    peakDay: 0,
    spikes: [41, 27, 13, 6],
  };
  const expoLinks = [
    {
      channel: "WhatsApp",
      placement: null,
      partner: null,
      prefix: "buildexpo",
      alias: "wa",
      clicks: 1840,
      reg: 0.11,
      enq: 0.02,
    },
    {
      channel: "Email",
      placement: null,
      partner: null,
      prefix: "buildexpo",
      alias: "newsletter",
      clicks: 1210,
      reg: 0.15,
      enq: 0.03,
    },
    {
      channel: "LinkedIn",
      placement: null,
      partner: null,
      prefix: "buildexpo",
      alias: "li",
      clicks: 760,
      reg: 0.08,
      enq: 0.04,
    },
    {
      channel: "Instagram",
      placement: null,
      partner: null,
      prefix: "buildexpo",
      alias: "ig",
      clicks: 690,
      reg: 0.05,
      enq: 0.01,
    },
    {
      channel: "Print",
      placement: "Metro station hoarding – MG Road",
      partner: null,
      clicks: 520,
      reg: 0.09,
      enq: 0.02,
    },
    {
      channel: "Print",
      placement: "Brochure back cover",
      partner: null,
      clicks: 310,
      reg: 0.12,
      enq: 0.05,
    },
    {
      channel: "Print",
      placement: "Registration desk standee",
      partner: null,
      clicks: 240,
      reg: 0.18,
      enq: 0.03,
    },
    {
      channel: "Partner",
      placement: "Hall A entrance",
      partner: "Kaveri Tiles",
      clicks: 430,
      reg: 0.1,
      enq: 0.07,
    },
    {
      channel: "Partner",
      placement: "Booth B-14 counter",
      partner: "Apex Steelworks",
      clicks: 285,
      reg: 0.09,
      enq: 0.08,
    },
    {
      channel: "Partner",
      placement: "Hall C lounge",
      partner: "GreenLeaf Interiors",
      clicks: 260,
      reg: 0.11,
      enq: 0.06,
    },
    {
      channel: "Partner",
      placement: "Food court table tent",
      partner: "Northwind Glass",
      clicks: 175,
      reg: 0.07,
      enq: 0.05,
    },
  ];
  let kaveriLink;
  for (const [i, l] of expoLinks.entries()) {
    const url = await link(aarav, {
      to: expoTo,
      campaign: expo,
      channel: l.channel,
      partner: l.partner,
      placement: l.placement,
      prefix: l.prefix,
      alias: l.alias ? l.alias : null,
      domainId: domain.id,
      createdDaysAgo: 60 - i,
    });
    if (l.partner === "Kaveri Tiles") kaveriLink = url;
    await traffic(aarav, url, l.clicks, expoWindow, expo, {
      registration: l.reg,
      enquiry: l.enq,
    });
  }

  // --- Campaign 2: founders meetup, registrations only ---
  const meetupWindow = { fromDay: 34, toDay: 3, peakDay: 5, spikes: [20, 9] };
  for (const [i, l] of [
    { channel: "LinkedIn", clicks: 520, reg: 0.13 },
    { channel: "WhatsApp", clicks: 410, reg: 0.16 },
    { channel: "Email", clicks: 330, reg: 0.19 },
    { channel: "Partner", partner: "Lumen Media", clicks: 140, reg: 0.1 },
  ].entries()) {
    const url = await link(aarav, {
      to: "https://www.sarovarexpo.com/founders-meetup",
      campaign: meetup,
      channel: l.channel,
      partner: l.partner,
      prefix: "meetup",
      createdDaysAgo: 36 - i,
    });
    await traffic(aarav, url, l.clicks, meetupWindow, meetup, {
      registration: l.reg,
    });
  }

  // --- Campaign 3: dealer onboarding, link clicks only ---
  for (const [i, l] of [
    { channel: "Email", placement: null, clicks: 260 },
    { channel: "SMS", placement: null, clicks: 210 },
    { channel: "Print", placement: "Dealer kit insert", clicks: 120 },
  ].entries()) {
    const url = await link(aarav, {
      to: "https://partners.sarovarexpo.com/dealer-onboarding",
      campaign: dealers,
      channel: l.channel,
      placement: l.placement,
      createdDaysAgo: 25 - i,
    });
    await traffic(
      aarav,
      url,
      l.clicks,
      { fromDay: 24, toDay: 0, peakDay: 8 },
      dealers,
    );
  }

  // --- Campaign 4: finished festive offer, now disabled ---
  for (const [i, l] of [
    { channel: "WhatsApp", clicks: 980, enq: 0.04 },
    { channel: "Instagram", clicks: 640, enq: 0.02 },
    { channel: "Email", clicks: 470, enq: 0.05 },
  ].entries()) {
    const url = await link(aarav, {
      to: "https://www.sarovarexpo.com/offers/diwali-stall",
      campaign: diwali,
      channel: l.channel,
      prefix: "diwali",
      createdDaysAgo: 90 - i,
    });
    await traffic(
      aarav,
      url,
      l.clicks,
      { fromDay: 59, toDay: 49, peakDay: 52, weekendFactor: 1.2 },
      diwali,
      { enquiry: l.enq },
    );
  }

  // --- Everyday links outside campaigns ---
  const everyday = [
    {
      to: "https://www.sarovarexpo.com/floor-plan-2027.pdf",
      alias: "floorplan",
      clicks: 640,
      ch: "default",
    },
    {
      to: "https://www.sarovarexpo.com/exhibitor-manual",
      alias: "exhibitor-manual",
      clicks: 455,
      ch: "email",
    },
    {
      to: "https://maps.google.com/?q=Bangalore+International+Exhibition+Centre",
      alias: "venue",
      clicks: 520,
      ch: "whatsapp",
    },
    {
      to: "https://www.youtube.com/watch?v=sarovar-highlights-2026",
      alias: "highlights",
      clicks: 390,
      ch: "youtube",
    },
    {
      to: "https://www.sarovarexpo.com/careers/event-associate",
      prefix: "jobs",
      alias: "event-associate",
      clicks: 210,
      ch: "linkedin",
    },
    {
      to: "https://www.sarovarexpo.com/press-kit",
      alias: "press",
      clicks: 140,
      ch: "email",
    },
    {
      to: "https://forms.sarovarexpo.com/volunteer-signup",
      prefix: "jobs",
      alias: "volunteers",
      clicks: 175,
      ch: "whatsapp",
    },
    {
      to: "https://www.sarovarexpo.com/blog/how-we-cut-queue-times",
      clicks: 260,
      ch: "linkedin",
    },
    {
      to: "https://www.sarovarexpo.com/sponsorship-deck-2027.pdf",
      alias: "sponsor",
      clicks: 95,
      ch: "email",
    },
    {
      to: "https://www.sarovarexpo.com/feedback/2026",
      alias: "feedback",
      clicks: 120,
      ch: "email",
      disabled: true,
    },
  ];
  for (const [i, l] of everyday.entries()) {
    const url = await link(aarav, {
      to: l.to,
      alias: l.alias ?? null,
      prefix: l.prefix,
      domainId: i % 3 === 0 ? domain.id : null,
      channel: null,
      disabledAt: l.disabled ? daysAgo(15) : null,
      createdDaysAgo: 75 - i * 6,
    });
    url.channel = l.ch;
    await traffic(
      aarav,
      url,
      l.clicks,
      { fromDay: Math.min(59, 75 - i * 6), toDay: l.disabled ? 15 : 0 },
      null,
    );
  }

  // --- Partner who receives Aarav's analytics ---
  const priya = await account({
    name: "Priya Nair",
    email: DEMO_EMAILS[1],
    createdDaysAgo: 40,
    plan: "free",
    cycle: null,
  });
  await db.analyticsShare.create({
    data: {
      urlId: kaveriLink.id,
      ownerId: aarav.id,
      campaignId: expo.id,
      email: priya.email,
      metrics: [
        "clicks",
        "timeline",
        "country",
        "device",
        "registrations",
        "enquiries",
      ],
      expiresAt: null,
      delivered: true,
    },
  });

  // --- Another organiser sharing a link WITH Aarav ("Shared with me") ---
  const rhea = await account({
    name: "Rhea Kapoor",
    email: DEMO_EMAILS[2],
    createdDaysAgo: 150,
    plan: "pro",
    cycle: "monthly",
  });
  const summit = await db.campaign.create({
    data: {
      userId: rhea.id,
      name: "Lumen Design Summit 2027",
      description: "Speaker and sponsor links for the summit.",
      registrations: false,
      enquiries: false,
    },
  });
  const summitLink = await link(rhea, {
    to: "https://www.lumenmedia.in/design-summit-2027",
    campaign: summit,
    channel: "Partner",
    partner: "Sarovar Events",
    placement: "Newsletter feature",
    createdDaysAgo: 30,
  });
  await traffic(
    rhea,
    summitLink,
    365,
    { fromDay: 29, toDay: 0, peakDay: 2, spikes: [12] },
    summit,
  );
  await db.analyticsShare.create({
    data: {
      urlId: summitLink.id,
      ownerId: rhea.id,
      campaignId: summit.id,
      email: aarav.email,
      metrics: ["clicks", "timeline", "country", "device", "referrer"],
      expiresAt: daysAgo(-45),
      delivered: true,
    },
  });

  // Each campaign offers the channels its links use, in order of first use.
  for (const c of [diwali, dealers, meetup, expo, summit]) {
    const urls = await db.url.findMany({
      where: { campaignId: c.id },
      orderBy: { createdAt: "asc" },
      select: { channel: true },
    });
    const channels = [...new Set(urls.map((u) => u.channel).filter(Boolean))];
    await db.campaign.update({ where: { id: c.id }, data: { channels } });
  }

  const [links, clicks, conversions] = await Promise.all([
    db.url.count({ where: { userId: aarav.id } }),
    db.clickEvent.count({ where: { userId: aarav.id } }),
    db.conversion.count({ where: { userId: aarav.id } }),
  ]);
  console.log(
    `Seeded demo account: ${links} links, ${clicks} clicks, ${conversions} conversions.`,
  );
  console.log(`Log in at http://127.0.0.1:37130/login`);
  console.log(`  Organiser: ${aarav.email}  /  ${PASSWORD}`);
  console.log(`  Partner:   ${priya.email}  /  ${PASSWORD}`);
} finally {
  await db.$disconnect();
}
