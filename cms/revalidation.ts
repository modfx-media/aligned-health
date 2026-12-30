import { revalidatePath, revalidateTag } from "next/cache";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from "payload";
import { CMS_CACHE_TAG } from "@/lib/cms/cache";

function pathOf(doc: unknown): string | null {
  if (!doc || typeof doc !== "object") return null;
  const path = (doc as { path?: unknown }).path;
  return typeof path === "string" && path.startsWith("/") ? path : null;
}

function revalidateCollection(slug: string, paths: Array<string | null>): void {
  try {
    revalidateTag(CMS_CACHE_TAG, "max");
    revalidateTag(`cms-${slug}`, "max");
  } catch (error) {
    console.warn(`[cms] revalidateTag failed for ${slug}`, error);
  }

  for (const path of new Set(paths)) {
    if (!path) continue;
    try {
      revalidatePath(path);
    } catch (error) {
      console.warn(`[cms] revalidatePath failed for ${path}`, error);
    }
  }
}

export const revalidateCMSOnChange: CollectionAfterChangeHook = ({
  collection,
  context,
  doc,
  previousDoc,
}) => {
  if (context?.disableRevalidate) return doc;
  revalidateCollection(collection.slug, [pathOf(doc), pathOf(previousDoc)]);
  return doc;
};

export const revalidateCMSOnDelete: CollectionAfterDeleteHook = ({
  collection,
  context,
  doc,
}) => {
  if (context?.disableRevalidate) return doc;
  revalidateCollection(collection.slug, [pathOf(doc)]);
  return doc;
};

export const revalidateCMSOnGlobalChange: GlobalAfterChangeHook = ({
  context,
  doc,
}) => {
  if (context?.disableRevalidate) return doc;
  try {
    revalidateTag(CMS_CACHE_TAG, "max");
  } catch (error) {
    console.warn("[cms] revalidateTag failed for global", error);
  }
  try {
    revalidatePath("/", "layout");
  } catch (error) {
    console.warn("[cms] revalidatePath layout failed", error);
  }
  return doc;
};
