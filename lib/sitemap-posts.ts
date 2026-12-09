import type { CMSSitemapFlags } from "@/lib/cms/query";
import { isPublishDateLive } from "@/lib/publish-date";

/**
 * Published CMS blog posts that the post list did not return.
 *
 * The sitemap normally gets posts from getPublishedSitePosts(). If that list
 * comes back without some CMS posts (for example when the posts query fails
 * and falls back), live /blog/* pages drop out of sitemap.xml even though
 * they render and appear on /blog. The sitemap-flags query already reads
 * every published routed document, so it is used as a second source here.
 * Only live, indexable posts are added; nothing is removed.
 */
export function missingCmsPostPaths(
  flags: readonly CMSSitemapFlags[],
  listedPaths: ReadonlySet<string>,
  now: Date = new Date(),
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const flag of flags) {
    if (flag.collection !== "posts") continue;
    if (!/^\/blog\/[^/]+$/.test(flag.path)) continue;
    if (flag.noIndex || flag.excludeFromSitemap) continue;
    if (!isPublishDateLive(flag.datePublished, now)) continue;
    if (listedPaths.has(flag.path) || seen.has(flag.path)) continue;
    seen.add(flag.path);
    out.push(flag.path);
  }
  return out;
}
