import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

// Compile just this dependency-free helper so the test runs on the project's
// CI Node 20 version as well as current Node releases.
const source = await readFile(new URL("../src/lib/redirect-interstitial.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { REDIRECT_DELAY_SECONDS, shouldShowRedirectInterstitial } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const url = "https://example.com/path?ref=one&next=two#section";
const desktop = {
  "sec-fetch-mode": "navigate",
  "sec-fetch-dest": "document",
  "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "user-agent": "Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36",
};

test("three-second delay for browser documents only", () => {
  assert.equal(REDIRECT_DELAY_SECONDS, 3);
  assert.equal(shouldShowRedirectInterstitial(new Headers(desktop), url), true);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ accept: "text/html", "user-agent": "Mozilla/5.0 Safari/605.1.15" }), url), true);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ ...desktop, "sec-fetch-dest": "empty", "sec-fetch-mode": "cors" }), url), false);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ accept: "*/*", "user-agent": "curl/8.0.0" }), url), false);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ ...desktop, "user-agent": "Mozilla/5.0 Googlebot" }), url), false);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ ...desktop, rsc: "1" }), url), false);
  assert.equal(shouldShowRedirectInterstitial(new Headers({ ...desktop, "next-router-prefetch": "1" }), url), false);
});

test("invalid or non-web targets do not enter the client page", () => {
  for (const value of ["javascript:alert(1)", "//example.com", "invalid", "mailto:test@example.com"]) {
    assert.equal(shouldShowRedirectInterstitial(new Headers(desktop), value), false);
  }
});

test("server kill switch restores direct redirects", () => {
  const previous = process.env.TINYUR_REDIRECT_ADS_ENABLED;
  try {
    process.env.TINYUR_REDIRECT_ADS_ENABLED = "false";
    assert.equal(shouldShowRedirectInterstitial(new Headers(desktop), url), false);
  } finally {
    if (previous === undefined) delete process.env.TINYUR_REDIRECT_ADS_ENABLED;
    else process.env.TINYUR_REDIRECT_ADS_ENABLED = previous;
  }
});
