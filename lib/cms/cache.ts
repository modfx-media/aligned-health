import { unstable_cache } from "next/cache";

export const CMS_CACHE_TAG = "cms";
export const CMS_REVALIDATE_SECONDS = 3600;

/**
 * Caches a public Payload read. The cached function must throw on failure
 * so a fallback is never stored. Callers that need a designed fallback use
 * withCMS(), which serves it uncached.
 */
export function cmsCached<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[],
  tags: string[] = [],
) {
  return unstable_cache(fn, keyParts, {
    tags: [CMS_CACHE_TAG, ...tags],
    revalidate: CMS_REVALIDATE_SECONDS,
  });
}
