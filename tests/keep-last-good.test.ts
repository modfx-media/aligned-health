import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fetchLiveGoogleReviews } from "../lib/google-reviews";
import { serveUncachedFallback } from "../lib/cms/safe";

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Places read throws when credentials are missing", async () => {
  const previousPlaces = process.env.GOOGLE_PLACES_API_KEY;
  const previousGoogle = process.env.GOOGLE_API_KEY;
  delete process.env.GOOGLE_PLACES_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  try {
    await assert.rejects(() => fetchLiveGoogleReviews(), /not configured/);
  } finally {
    if (previousPlaces !== undefined) process.env.GOOGLE_PLACES_API_KEY = previousPlaces;
    if (previousGoogle !== undefined) process.env.GOOGLE_API_KEY = previousGoogle;
  }
});

test("cached CMS readers throw instead of returning a fallback", () => {
  const query = source("../lib/cms/query.ts");
  const posts = source("../lib/cms/posts.ts");
  assert.match(query, /return findPublishedRoutedContent\(path\)/);
  assert.match(query, /return findSitemapFlags\(\)/);
  assert.doesNotMatch(query, /querySitemapFlags[\s\S]*withCMS/);
  assert.match(posts, /const posts = await findPublishedCmsPosts\(\)/);
  assert.doesNotMatch(posts, /withCMS\(\(\) => findPublishedCmsPosts/);
});

test("build fallback returns directly and runtime fallback waits for a request", async () => {
  const previousPhase = process.env.NEXT_PHASE;
  process.env.NEXT_PHASE = "phase-production-build";
  try {
    assert.equal(await serveUncachedFallback("designed"), "designed");
  } finally {
    if (previousPhase === undefined) delete process.env.NEXT_PHASE;
    else process.env.NEXT_PHASE = previousPhase;
  }

  await assert.rejects(() => serveUncachedFallback("designed"));
});

test("fallback helper calls connection before returning", () => {
  const safe = source("../lib/cms/safe.ts");
  assert.match(safe, /await connection\(\)/);
  assert.match(safe, /phase-production-build/);
  const reviews = source("../lib/google-reviews.ts");
  assert.match(reviews, /serveUncachedFallback\(fallbackPayload\(\)\)/);
  assert.match(reviews, /AbortSignal\.timeout\(PLACES_TIMEOUT_MS\)/);
});
