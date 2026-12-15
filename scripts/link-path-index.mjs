// Run from the TinyUR repo, after prisma generate. Defaults to a read-only audit.
import prismaPackage from "../generated/prisma/index.js";
import { isDeepStrictEqual } from "node:util";

const { PrismaClient } = prismaPackage;

const indexName = "urls_public_path_keys_unique";
const collection = "urls";
const options = { collation: { locale: "simple" }, allowDiskUse: true };

class MigrationError extends Error {}

const shape = {
  $jsonSchema: {
    bsonType: "object",
    required: ["shortCode"],
    properties: {
      shortCode: { bsonType: "string", minLength: 1 },
      prefix: { bsonType: ["string", "null"] },
      customAlias: { bsonType: ["string", "null"] },
    },
  },
};

// This mirrors publicLinkPathKeys. Reserve both the visible alias and the
// internal code since the redirect resolver accepts either one.
const paths = {
  $let: {
    vars: {
      scope: { $toLower: { $trim: { input: { $ifNull: ["$prefix", ""] } } } },
      alias: { $ifNull: ["$customAlias", ""] },
    },
    in: {
      $let: {
        vars: { base: { $cond: [{ $eq: ["$$scope", ""] }, "/", { $concat: ["/", "$$scope", "/"] }] } },
        in: {
          $setUnion: [
            [{ $concat: ["$$base", "$shortCode"] }],
            [{ $concat: ["$$base", { $cond: [{ $eq: ["$$alias", ""] }, "$shortCode", "$$alias"] }] }],
          ],
        },
      },
    },
  },
};

const validKeys = {
  $cond: [
    { $isArray: "$publicPathKeys" },
    { $setEquals: ["$publicPathKeys", paths] },
    false,
  ],
};
const validator = { $and: [shape, { $expr: validKeys }] };

async function aggregate(prisma, pipeline) {
  const result = await prisma.url.aggregateRaw({ pipeline, options });
  if (!Array.isArray(result)) throw new MigrationError("The link audit returned an unexpected response.");
  return result;
}

async function audit(prisma, showDetails) {
  const invalid = await aggregate(prisma, [
    { $match: { $nor: [shape] } },
    { $count: "total" },
  ]);
  if (invalid.length) {
    throw new MigrationError(`Found ${invalid[0].total} URL records with unsupported legacy field types. Nothing was changed by this audit.`);
  }

  const result = await aggregate(prisma, [
    { $project: { paths } },
    { $unwind: "$paths" },
    { $group: { _id: "$paths", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 25 },
  ]);
  if (result.length) {
    if (showDetails) console.table(result.map((row) => ({ path: row._id, links: row.count })));
    throw new MigrationError(
      `Found ${result.length === 25 ? "at least " : ""}${result.length} conflicting public paths. Resolve them manually before applying; no URLs are renamed or removed by this script.`,
    );
  }
  console.log("Link path audit passed: no duplicate paths or invalid legacy records were found.");
}

async function run(prisma, args) {
  const flags = new Set(args);
  if ([...flags].some((arg) => !["--apply", "--show-conflicts"].includes(arg))) {
    throw new MigrationError("Usage: link-path-index.mjs [--apply] [--show-conflicts]");
  }
  const apply = flags.has("--apply");
  await audit(prisma, flags.has("--show-conflicts"));
  if (!apply) return;

  const collections = await prisma.$runCommandRaw({
    listCollections: 1,
    filter: { name: collection },
  });
  const info = collections.cursor?.firstBatch?.[0];
  const locale = info?.options?.collation?.locale;
  if (locale && locale !== "simple") {
    throw new MigrationError("The urls collection has a non-binary collation. Review how the redirect resolver compares aliases before installing this index.");
  }
  const existingValidator = info?.options?.validator;
  if (existingValidator && Object.keys(existingValidator).length &&
      !isDeepStrictEqual(existingValidator, validator)) {
    throw new MigrationError("The urls collection has another validator. Have a database administrator combine the rules instead of overwriting it.");
  }

  if (!info) await prisma.$runCommandRaw({ create: collection });
  const backfill = await prisma.$runCommandRaw({
    update: collection,
    updates: [{
      q: { $expr: { $not: [validKeys] } },
      u: [{ $set: { publicPathKeys: paths } }],
      multi: true,
    }],
    writeConcern: { w: "majority" },
  });
  if (backfill.writeErrors?.length || backfill.writeConcernError) {
    throw new MigrationError("The path backfill did not finish. Leave link mutations paused and investigate before retrying.");
  }

  // Block stale apps and manual writes from bypassing the index with an
  // omitted or mismatched key array. Existing destinations are unchanged.
  await prisma.$runCommandRaw({
    collMod: collection,
    validator,
    validationLevel: "strict",
    validationAction: "error",
    writeConcern: { w: "majority" },
  });
  const remaining = await aggregate(prisma, [
    { $match: { $expr: { $not: [validKeys] } } },
    { $limit: 1 },
  ]);
  if (remaining.length) {
    throw new MigrationError("A URL changed during the rollout. Keep link mutations paused, audit, and rerun the migration.");
  }

  // Publish the index last: the app uses its presence as the write gate.
  await prisma.$runCommandRaw({
    createIndexes: collection,
    indexes: [{
      name: indexName, key: { publicPathKeys: 1 }, unique: true,
      collation: { locale: "simple" },
    }],
    writeConcern: { w: "majority" },
  });

  console.log(`Applied ${indexName} and strict path validation. Backfilled ${backfill.nModified ?? 0} URL records.`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new MigrationError("DATABASE_URL is missing. Load it from the intended environment.");
  const prisma = new PrismaClient();
  try {
    await run(prisma, process.argv.slice(2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof MigrationError ? error.message : `Path migration failed (${error?.code ?? "MongoDB command error"}). Check the database command and permissions. Do not unpause writes until the migration succeeds.`);
  process.exitCode = 1;
});
