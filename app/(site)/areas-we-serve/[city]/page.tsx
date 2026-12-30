import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityDetailView } from "@/lib/cms/catalog-views";
import { CMSRoute } from "@/lib/cms/CMSRoute";
import { metadataForPath } from "@/lib/cms/metadata";
import { getAllLocationSlugs, getLocationBySlug } from "@/lib/locations";
import { buildCityOverview } from "@/lib/serviceAreas";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ city: string }>;
}

export async function generateStaticParams(): Promise<{ city: string }[]> {
  return getAllLocationSlugs().map((city) => ({ city }));
}

export const dynamicParams = false;

const LAGUNA_HILLS_HUB_TITLE =
  "Laguna Hills Chiropractic & Recovery Care · Aligned Health";
const LAGUNA_HILLS_HUB_DESCRIPTION =
  "Chiropractic and recovery care for Laguna Hills residents: one-on-one visits with Dr. Dustin Hack and Dr. Tara Hadden, spinal decompression, and PPO checks.";

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { city } = await params;
  const location = getLocationBySlug(city);
  if (!location) return { title: "Not Found" };

  const url = `/areas-we-serve/${location.slug}`;
  // The home-city hub must not compete with the homepage for
  // "chiropractor laguna hills", so it gets its own title and description.
  const title = location.home
    ? LAGUNA_HILLS_HUB_TITLE
    : `Chiropractor in ${location.name}, CA · Aligned Health`;
  const description = location.home
    ? LAGUNA_HILLS_HUB_DESCRIPTION
    : `Chiropractor for ${location.name} patients at our Laguna Hills office. Drive is about ${location.driveMinutes} minutes via ${location.freeway}. Most PPO plans accepted.`;
  const image = "/images/about/about-hero-office.jpg";

  return metadataForPath(url, {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      images: [
        {
          url: image,
          width: 768,
          height: 1024,
          alt: "Aligned Health interior office in Laguna Hills",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  });
}

export default async function CityAreaPage({ params }: PageProps) {
  const { city } = await params;
  const location = getLocationBySlug(city);
  if (!location) notFound();

  const content = buildCityOverview(location);

  return (
    <CMSRoute path={`/areas-we-serve/${location.slug}`}>
      <CityDetailView location={location} content={content} />
    </CMSRoute>
  );
}
