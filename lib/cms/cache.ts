import { unstable_cache } from "next/cache";

export const CMS_CACHE_TAG = "cms";
export const CMS_REVALIDATE_SECONDS = 3600;

/**
 * Caches a public Payload read. Errors are not cached, so a database outage
 * falls back to the designed content on the next call instead of pinning it.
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
