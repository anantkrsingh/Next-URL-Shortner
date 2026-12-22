import { MongoClient } from "mongodb";

const replacementName = "users_googleId_string_key";
const legacyName = "users_googleId_key";
let client;
let operation = "connect to MongoDB";

try {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing.");
  }

  client = new MongoClient(process.env.DATABASE_URL);
  const users = client.db().collection("users");

  operation = "create the partial Google ID index";
  await users.createIndex(
    { googleId: 1 },
    {
      name: replacementName,
      unique: true,
      partialFilterExpression: { googleId: { $type: "string" } },
    }
  );

  operation = "remove the legacy Google ID index";
  try {
    await users.dropIndex(legacyName);
  } catch (error) {
    if (error.code !== 27) throw error;
  }

  console.log("Google ID index is ready.");
} catch (error) {
  const message = String(error.message).replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted MongoDB URI]");
  console.error(`Could not ${operation}: ${message}`);
  process.exitCode = 1;
} finally {
  await client?.close();
}
