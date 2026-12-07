import assert from "node:assert/strict";
import { test } from "node:test";
import { missingCmsPostPaths } from "../lib/sitemap-posts";
const now = new Date("2026-12-07T17:00:00Z");
const flags = [
  { path: "/blog/chiropractor-visit-for-winter-stiffness", collection: "posts", datePublished: "2026-11-30T12:00:00.000Z" },
  { path: "/blog/choosing-chiropractor-credentials-vs-convenience", collection: "posts", datePublished: "2026-11-24T12:00:00.000Z" },
  { path: "/blog/already-listed", collection: "posts", datePublished: "2026-10-01" },
  { path: "/blog/future-post", collection: "posts", datePublished: "2026-12-20T12:00:00.000Z" },
  { path: "/blog/hidden", collection: "posts", excludeFromSitemap: true },
  { path: "/blog/noindex", collection: "posts", noIndex: true },
  { path: "/services/cupping", collection: "services" },
  { path: "/blog/chiropractor-visit-for-winter-stiffness", collection: "posts", datePublished: "2026-11-30" },
];
test("adds only live, indexable, unlisted CMS posts once", () => {
  assert.deepEqual(missingCmsPostPaths(flags, new Set(["/blog/already-listed"]), now), [
    "/blog/chiropractor-visit-for-winter-stiffness",
    "/blog/choosing-chiropractor-credentials-vs-convenience",
  ]);
});
test("no flags (CMS down) adds nothing", () => {
  assert.deepEqual(missingCmsPostPaths([], new Set(), now), []);
});
