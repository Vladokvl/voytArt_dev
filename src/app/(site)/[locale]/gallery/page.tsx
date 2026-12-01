import { db } from "~/lib/db";
import { checkComingSoonGuard } from "~/lib/site-settings";
import { siteUrl } from "~/lib/site-url";
import GalleryHero from "~/components/gallery/GalleryHero";
import OurStory from "~/components/gallery/OurStory";
import GalleryPosts from "~/components/gallery/GalleryPosts";

import { type Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params?: Promise<{ locale?: string }>;
}): Promise<Metadata> {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale ?? "uk";
  const isEn = locale === "en";

  return {
    title: isEn ? "Gallery & Stories | VoytArt" : "Галерея та Історії | VoytArt",
    description: isEn
      ? "Explore exhibition highlights, behind-the-scenes stories, and artist profiles at VoytArt Gallery."
      : "Дізнайтеся більше про виставки, історії створення картин та митців у просторі сучасної галереї VoytArt.",
    alternates: {
      canonical: `${siteUrl}/${locale}/gallery`,
      languages: {
        "en-US": `${siteUrl}/en/gallery`,
        "uk-UA": `${siteUrl}/uk/gallery`,
      },
    },
    openGraph: {
      title: isEn
        ? "VoytArt Gallery — Stories & Exhibitions"
        : "VoytArt Gallery — Історії та Виставки",
      description: isEn
        ? "Exhibition highlights, behind-the-scenes stories, and contemporary art events."
        : "Дізнайтеся більше про виставки, історії створення картин та митців у просторі сучасної галереї VoytArt.",
      images: [
        {
          url: "/pagesImages/galleryPageHero.jpg",
          width: 1200,
          height: 630,
          alt: "VoytArt Gallery",
        },
      ],
    },
  };
}

export const revalidate = 60;

export default async function GalleryPage({
  params,
}: {
  params?: Promise<{ locale?: string }>;
}) {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale ?? "uk";
  await checkComingSoonGuard(locale);

  const limit = 6;
  const [posts, total] = await Promise.all([
    db.galleryPost.findMany({
      orderBy: { date: "desc" },
      take: limit,
      select: { id: true, title: true, titleUk: true, content: true, contentUk: true, coverUrl: true, date: true },
    }),
    db.galleryPost.count(),
  ]);
  const hasMore = posts.length < total;

  return (
    <div>
      <GalleryHero />
      <OurStory />
      <GalleryPosts initialPosts={posts} initialHasMore={hasMore} limit={limit} />
    </div>
  );
}
