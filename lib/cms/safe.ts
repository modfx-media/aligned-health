import { connection } from "next/server";

export function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

/**
 * Serve a designed fallback for this request only.
 * During `next build`, return it directly so an unreachable database still
 * produces a static page. At runtime, `connection()` keeps that fallback out
 * of the ISR cache. A failed background regeneration then leaves the last
 * good page in place. Route `revalidate` stays 3600; Next does not let one
 * render shorten that window, so a build-time fallback refreshes on the
 * normal ISR interval or when a CMS write revalidates the path.
 */
export async function serveUncachedFallback<T>(fallback: T): Promise<T> {
  if (!isProductionBuild()) {
    await connection();
  }
  return fallback;
}

export async function withCMS<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("[cms]", error);
    return serveUncachedFallback(fallback);
  }
}
