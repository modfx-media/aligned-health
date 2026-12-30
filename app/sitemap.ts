import type { MetadataRoute } from "next";

export const revalidate = 3600;
import { querySitemapFlags } from "@/lib/cms/query";
import { isProductionBuild } from "@/lib/cms/safe";
import { ROUTES, SITE_URL } from "@/lib/site";
import { loadPublishedSitePosts } from "@/lib/ranked/site-posts";
import { getAllPosts } from "@/lib/blog";
import { getAllServices } from "@/lib/services";
import { LOCATIONS } from "@/lib/locations";
import { missingCmsPostPaths } from "@/lib/sitemap-posts";
import { isPublishDateLive } from "@/lib/publish-date";
import type { CMSSitemapFlags } from "@/lib/cms/query";
import type { BlogPost } from "@/lib/blog";

/**
 * Sitemap lists URLs only. Google ignores changefreq and priority.
 * lastmod is omitted on static routes so we do not stamp every URL as "today".
 * Blog posts keep lastmod from their real publish/modified dates.
 * Published CMS flags can hide a URL (noIndex / excludeFromSitemap).
 *
 * Runtime reads are strict: a failed CMS or blog read throws so Next keeps
 * the previous sitemap. During `next build`, a failed read falls back to the
 * designed URL list so the build can finish.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let posts: BlogPost[];
  let flags: CMSSitemapFlags[];
  try {
    posts = await loadPublishedSitePosts();
    flags = await querySitemapFlags();
  } catch (error) {
    if (!isProductionBuild()) throw error;
    console.error("[sitemap] build read failed, using designed URLs", error);
    posts = getAllPosts().filter((post) => isPublishDateLive(post.datePublished));
    flags = [];
  }
  const flagsByPath = new Map(flags.map((flag) => [flag.path, flag]));

  const staticEntries: MetadataRoute.Sitemap = ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.dateModified ?? post.datePublished),
  }));

  // Live CMS posts the list above missed (see lib/sitemap-posts.ts).
  const listedPostPaths = new Set(posts.map((post) => `/blog/${post.slug}`));
  const missingPostEntries: MetadataRoute.Sitemap = missingCmsPostPaths(
    flags,
    listedPostPaths,
  ).map((path) => ({ url: `${SITE_URL}${path}` }));

  const serviceEntries: MetadataRoute.Sitemap = getAllServices().map(
    (service) => ({
      url: `${SITE_URL}/services/${service.slug}`,
    }),
  );

  const cityEntries: MetadataRoute.Sitemap = LOCATIONS.map((location) => ({
    url: `${SITE_URL}/areas-we-serve/${location.slug}`,
  }));

  const cityServiceEntries: MetadataRoute.Sitemap = LOCATIONS.flatMap(
    (location) =>
      getAllServices().map((service) => ({
        url: `${SITE_URL}/areas-we-serve/${location.slug}/${service.slug}`,
      })),
  );

  return [
    ...staticEntries,
    ...serviceEntries,
    ...cityEntries,
    ...cityServiceEntries,
    ...postEntries,
    ...missingPostEntries,
  ]
    .filter((entry) => {
      const path = entry.url.replace(SITE_URL, "") || "/";
      const flag = flagsByPath.get(path);
      if (!flag) return true;
      return !flag.noIndex && !flag.excludeFromSitemap;
    })
    .map((entry) => {
      const path = entry.url.replace(SITE_URL, "") || "/";
      const flag = flagsByPath.get(path);
      const lastModified =
        flag?.sourceUpdatedAt || flag?.updatedAt || entry.lastModified;
      return lastModified ? { ...entry, lastModified } : entry;
    });
}
