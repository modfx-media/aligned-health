import type { RoutingCollection } from "@/cms/fields";
import { ROUTING_COLLECTIONS } from "@/cms/fields";
import { cmsCached } from "./cache";
import { getCMS } from "./payload";
import { withCMS } from "./safe";

export type RoutedContent = {
  collection: RoutingCollection;
  doc: Record<string, unknown>;
};

function depthFor(path: string): number {
  return path.startsWith("/blog/") ? 2 : 0;
}

const findPublishedRoutedContent = cmsCached(
  async (path: string): Promise<RoutedContent | null> => {
    const payload = await getCMS();

    for (const collection of ROUTING_COLLECTIONS) {
      const result = await payload.find({
        collection,
        where: {
          and: [{ path: { equals: path } }, { _status: { equals: "published" } }],
        },
        limit: 1,
        depth: depthFor(path),
        overrideAccess: false,
      });
      const doc = result.docs[0];
      if (doc) {
        return { collection, doc: doc as Record<string, unknown> };
      }
    }

    return null;
  },
  ["cms-routed-content"],
  ["cms-routed"],
);

/** Published lookup. Throws when the database read fails. */
export async function queryRoutedContentByPath(
  path: string,
): Promise<RoutedContent | null> {
  return findPublishedRoutedContent(path);
}

/** Designed-page fallback. A failed read is not stored in the ISR cache. */
export async function queryRoutedContentOrFallback(
  path: string,
): Promise<RoutedContent | null> {
  return withCMS(() => findPublishedRoutedContent(path), null);
}

/** Latest draft (or published) version. Only the /next/draft preview route calls this. */
export async function queryDraftRoutedContentByPath(
  path: string,
): Promise<RoutedContent | null> {
  return withCMS(async () => {
    const payload = await getCMS();

    for (const collection of ROUTING_COLLECTIONS) {
      const result = await payload.find({
        collection,
        where: { path: { equals: path } },
        limit: 1,
        depth: depthFor(path),
        draft: true,
        overrideAccess: true,
      });
      const doc = result.docs[0];
      if (doc) {
        return { collection, doc: doc as Record<string, unknown> };
      }
    }

    return null;
  }, null);
}

export type CMSSitemapFlags = {
  path: string;
  /** Routing collection the document lives in (e.g. "posts"). */
  collection?: string;
  /** Scheduled publish date, for posts. */
  datePublished?: string;
  noIndex?: boolean;
  excludeFromSitemap?: boolean;
  updatedAt?: string;
  sourceUpdatedAt?: string;
};

const findSitemapFlags = cmsCached(
  async (): Promise<CMSSitemapFlags[]> => {
    const payload = await getCMS();
    const flags: CMSSitemapFlags[] = [];

    for (const collection of ROUTING_COLLECTIONS) {
      const result = await payload.find({
        collection,
        where: {
          _status: { equals: "published" },
        },
        limit: 10000,
        depth: 0,
        overrideAccess: false,
      });

      for (const doc of result.docs) {
        const record = doc as Record<string, unknown>;
        const meta =
          record.meta && typeof record.meta === "object"
            ? (record.meta as Record<string, unknown>)
            : {};
        if (typeof record.path !== "string") continue;
        flags.push({
          path: record.path,
          collection,
          datePublished:
            typeof record.datePublished === "string"
              ? record.datePublished
              : undefined,
          noIndex: Boolean(meta.noIndex ?? record.noIndex),
          excludeFromSitemap: Boolean(
            meta.excludeFromSitemap ?? record.excludeFromSitemap,
          ),
          updatedAt:
            typeof record.updatedAt === "string" ? record.updatedAt : undefined,
          sourceUpdatedAt:
            typeof record.sourceUpdatedAt === "string"
              ? record.sourceUpdatedAt
              : undefined,
        });
      }
    }

    return flags;
  },
  ["cms-sitemap-flags"],
  ["cms-sitemap"],
);

/** Sitemap flags. Throws when the database read fails so a partial sitemap is not cached. */
export async function querySitemapFlags(): Promise<CMSSitemapFlags[]> {
  return findSitemapFlags();
}
