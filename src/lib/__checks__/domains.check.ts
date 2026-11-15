// Run: npx tsx src/lib/__checks__/domains.check.ts
import assert from "node:assert";
import { isRootDomain, normalizeHostname } from "../domains";

assert.equal(normalizeHostname("https://Go.Brand.com/path?x=1"), "go.brand.com");
assert.equal(normalizeHostname("brand.com."), "brand.com");
assert.equal(normalizeHostname("not a domain"), null);
assert.equal(normalizeHostname("-bad.com"), null);
assert.equal(normalizeHostname("localhost"), null);
assert.ok(isRootDomain("brand.com"));
assert.ok(isRootDomain("brand.co.in"));
assert.ok(!isRootDomain("go.brand.com"));
assert.ok(!isRootDomain("go.brand.co.uk"));
console.log("domains ok");
