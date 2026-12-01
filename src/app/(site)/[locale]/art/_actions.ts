"use server";
import { db } from "~/lib/db";

import { cookies } from "next/headers";
import { getCachedSiteSettings } from "~/lib/site-settings";
import { isValidPreviewToken } from "~/lib/preview";

const MAX_LIMIT = 50;
const MAX_OFFSET = 10_000;

export async function fetchPaginatedPaintings(
  offset: number,
  limit: number,
  artistId?: number | null,
  collectionId?: number | null,
  isNeonMode?: boolean
) {
  const settings = await getCachedSiteSettings();
  if (settings.comingSoonMode) {
    const cookieStore = await cookies();
    const isPreview = isValidPreviewToken(cookieStore.get("voytart_preview")?.value);
    if (!isPreview) {
      return { paintings: [], hasMore: false };
    }
  }

  const safeOffset = Number.isInteger(offset) && offset > 0 ? Math.min(offset, MAX_OFFSET) : 0;
  const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : 9;

  const where = {
    ...(artistId ? { authorId: artistId } : { author: { active: true } }),
    ...(collectionId ? { collectionId: collectionId } : {}),
    ...(isNeonMode ? { hasNeon: true } : {}),
  };

  const [paintings, total] = await Promise.all([
    db.painting.findMany({
      where,
      include: {
        author: true,
        media: { orderBy: { order: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
      skip: safeOffset,
      take: safeLimit,
    }),
    db.painting.count({ where }),
  ]);

  return {
    paintings,
    hasMore: safeOffset + paintings.length < total,
  };
}
