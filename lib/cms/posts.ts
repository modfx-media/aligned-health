import type { BlogPost } from "@/lib/blog";
import { isPublishDateLive } from "@/lib/publish-date";
import { isSharedDefaultCover } from "./media-url";
import { cmsCached } from "./cache";
import { getCMS } from "./payload";
import { mapPost } from "./mappers";

export function mergePostsBySlug(
  fallback: readonly BlogPost[],
  cms: readonly BlogPost[],
): BlogPost[] {
  const bySlug = new Map<string, BlogPost>();
  for (const post of fallback) {
    if (post.slug) bySlug.set(post.slug, post);
  }
  for (const post of cms) {
    if (!post.slug) continue;
    const previous = bySlug.get(post.slug);
    if (
      previous &&
      isSharedDefaultCover(post.hero.src) &&
      !isSharedDefaultCover(previous.hero.src)
    ) {
      bySlug.set(post.slug, { ...post, hero: previous.hero });
      continue;
    }
    bySlug.set(post.slug, post);
  }
  return [...bySlug.values()].sort((a, b) =>
    b.datePublished.localeCompare(a.datePublished),
  );
}

const findPublishedCmsPosts = cmsCached(
  async (): Promise<BlogPost[]> => {
    const payload = await getCMS();
    const result = await payload.find({
      collection: "posts",
      where: {
        _status: {
          equals: "published",
        },
      },
      sort: "-datePublished",
      depth: 2,
      limit: 200,
      overrideAccess: false,
    });

    return result.docs.map((doc) =>
      mapPost(doc as unknown as Record<string, unknown>),
    );
  },
  ["cms-published-posts"],
  ["cms-posts"],
);

/** Published Payload posts. Throws when the database read fails. */
export async function getPublishedCmsPosts(): Promise<BlogPost[]> {
  const posts = await findPublishedCmsPosts();
  return posts.filter(
    (post) => post.slug && post.title && isPublishDateLive(post.datePublished),
  );
}
