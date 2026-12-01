"use server";
import { db } from "~/lib/db";

import { cookies } from "next/headers";
import { getCachedSiteSettings } from "~/lib/site-settings";
import { isValidPreviewToken } from "~/lib/preview";

/** Жорсткі ліміти пагінації — захист від DoS довільними offset/limit */
const MAX_LIMIT = 24;
const MAX_OFFSET = 10_000;

export async function fetchPaginatedPosts(offset: number, limit: number) {
  const settings = await getCachedSiteSettings();
  if (settings.comingSoonMode) {
    const cookieStore = await cookies();
    const isPreview = isValidPreviewToken(cookieStore.get("voytart_preview")?.value);
    if (!isPreview) {
      return { posts: [], hasMore: false };
    }
  }

  // Валідація та клампінг вхідних чисел: будь-яке сміття від клієнта
  // перетворюється на безпечні значення замість необмеженої вибірки
  const safeOffset =
    Number.isInteger(offset) && offset > 0 ? Math.min(offset, MAX_OFFSET) : 0;
  const safeLimit =
    Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : 12;

  const [posts, total] = await Promise.all([
    db.galleryPost.findMany({
      orderBy: { date: "desc" },
      skip: safeOffset,
      take: safeLimit,
      select: { id: true, title: true, titleUk: true, content: true, contentUk: true, coverUrl: true, date: true },
    }),
    db.galleryPost.count(),
  ]);

  return {
    posts,
    hasMore: safeOffset + posts.length < total,
  };
}
