import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { LivePreviewListener } from "@/lib/cms/LivePreviewListener";
import { metadataForDraftDoc } from "@/lib/cms/metadata";
import { queryDraftRoutedContentByPath } from "@/lib/cms/query";
import { RenderRoutedContent } from "@/lib/cms/RenderRoutedContent";

const DRAFT_ROBOTS: Metadata = {
  robots: { index: false, follow: false },
};

type DraftPageProps = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function draftOffHref(
  path: string,
  searchParams: Record<string, string | string[] | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "cms_draft") continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) query.append(key, item);
    }
  }
  query.set("cms_draft", "off");
  return `${path}?${query.toString()}`;
}

async function draftPath(params: DraftPageProps["params"]): Promise<string> {
  const { path = [] } = await params;
  return path.length ? `/${path.join("/")}` : "/";
}

export async function generateMetadata({
  params,
}: DraftPageProps): Promise<Metadata> {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return DRAFT_ROBOTS;
  const routed = await queryDraftRoutedContentByPath(await draftPath(params));
  if (!routed) return DRAFT_ROBOTS;
  return metadataForDraftDoc(routed.doc);
}

/**
 * Reached only through the proxy rewrite of requests carrying the draft
 * bypass cookie. Public pages never call draftMode().
 */
export default async function DraftPreviewPage({
  params,
  searchParams,
}: DraftPageProps) {
  const publicPath = await draftPath(params);
  const query = await searchParams;

  const { isEnabled } = await draftMode();
  const routed = isEnabled ? await queryDraftRoutedContentByPath(publicPath) : null;

  if (!routed) redirect(draftOffHref(publicPath, query));

  return (
    <>
      <LivePreviewListener />
      <RenderRoutedContent routed={routed} draft />
    </>
  );
}
