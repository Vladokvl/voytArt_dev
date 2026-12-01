import { db } from "~/lib/db";
import { notFound } from "next/navigation";
import { checkComingSoonGuard } from "~/lib/site-settings";
import PostHero from "~/components/gallery/posts/PostHero";
import PostContent from "~/components/gallery/posts/PostContent";
import PostMedia from "~/components/gallery/posts/PostMedia";
import JsonLd from "~/components/seo/JsonLd";
import { siteUrl } from "~/lib/site-url";
import { type Metadata } from "next";
import { cache } from "react";

import { parseIdParam } from "~/lib/parse-id";

const getGalleryPost = cache(async (numericId: number) => {
  return db.galleryPost.findUnique({
    where: { id: numericId },
    include: { media: { orderBy: { order: "asc" } } },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string; locale?: string }>;
}): Promise<Metadata> {
  const { postId, locale = "uk" } = await params;
  const isEn = locale === "en";
  const numericId = parseIdParam(postId);
  if (!numericId) return {};

  const post = await getGalleryPost(numericId);
  if (!post) return {};

  const postTitle = isEn ? post.title : (post.titleUk ?? post.title);
  const rawContent = isEn ? post.content : (post.contentUk ?? post.content);
  const description = rawContent.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 160).trim();

  return {
    title: `${postTitle} | VoytArt Gallery`,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/gallery/${post.id}`,
      languages: {
        "en-US": `${siteUrl}/en/gallery/${post.id}`,
        "uk-UA": `${siteUrl}/uk/gallery/${post.id}`,
      },
    },
    openGraph: {
      title: postTitle,
      description,
      type: "article",
      images: post.coverUrl
        ? [
            {
              url: post.coverUrl,
              width: 1200,
              height: 630,
              alt: postTitle,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: postTitle,
      description,
      images: post.coverUrl ? [post.coverUrl] : [],
    },
  };
}

export const revalidate = 60;

export default async function GalleryPostPage({
  params,
}: {
  params: Promise<{ postId: string; locale?: string }>;
}) {
  const { postId, locale = "uk" } = await params;
  await checkComingSoonGuard(locale);

  const numericId = parseIdParam(postId);
  if (!numericId) notFound();

  const post = await getGalleryPost(numericId);
  if (!post) notFound();

  // Schema.org Article — структуровані дані для Rich Snippets
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    url: `${siteUrl}/gallery/${post.id}`,
    ...(post.coverUrl ? { image: [post.coverUrl] } : {}),
    datePublished: (post.date ?? post.createdAt).toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      "@type": "Organization",
      name: "VoytArt Gallery",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "VoytArt Gallery",
      url: siteUrl,
    },
  };

  return (
    <div>
      <JsonLd schema={articleJsonLd} />
      <PostHero post={post} />
      <PostContent post={post} />
      <PostMedia items={post.media} />
    </div>
  );
}
