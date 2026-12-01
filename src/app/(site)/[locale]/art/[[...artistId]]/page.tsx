import ArtHero from "~/components/art/ArtHero";
import CollectionFilter from "~/components/art/CollectionFilter";
import NeonToggle from "~/components/art/NeonToggle";
import PaintingGrid from "~/components/art/PaintingGrid";
import ArtGalleryTitle from "~/components/art/ArtGalleryTitle";
import JsonLd from "~/components/seo/JsonLd";
import { db } from "~/lib/db";
import { parseIdParam } from "~/lib/parse-id";
import { checkComingSoonGuard } from "~/lib/site-settings";
import { siteUrl } from "~/lib/site-url";
import styles from "./art.module.scss";
import { type Metadata } from "next";
import { Suspense } from "react";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params?: Promise<{ locale?: string }>;
  searchParams: Promise<{ artist?: string; collection?: string }>;
}): Promise<Metadata> {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale ?? "uk";
  const isEn = locale === "en";
  const { artist, collection } = await searchParams;

  const alternates = {
    canonical: `${siteUrl}/${locale}/art`,
    languages: {
      "en-US": `${siteUrl}/en/art`,
      "uk-UA": `${siteUrl}/uk/art`,
    },
  };

  if (artist) {
    const artistId = parseIdParam(artist);
    const author = artistId
      ? await db.author.findUnique({
          where: { id: artistId },
          select: { firstName: true, firstNameUk: true, lastName: true, lastNameUk: true, bio: true, bioUk: true, photoUrl: true },
        })
      : null;
    if (author) {
      const fName = isEn ? author.firstName : (author.firstNameUk ?? author.firstName);
      const lName = isEn ? author.lastName : (author.lastNameUk ?? author.lastName);
      const name = `${fName} ${lName}`.trim();
      const rawBio = isEn ? author.bio : (author.bioUk ?? author.bio);
      const desc = rawBio ?? (isEn ? `Original contemporary paintings and collections by ${name}.` : `Оригінальні картини та колекції сучасного мистецтва від ${name}.`);
      return {
        title: isEn ? `${name} — Artworks & Paintings` : `${name} — Картини та арт-роботи`,
        description: desc,
        alternates,
        openGraph: {
          title: `${name} — VoytArt Gallery`,
          description: desc,
          images: author.photoUrl
            ? [{ url: author.photoUrl, width: 800, height: 800, alt: name }]
            : [{ url: "/pagesImages/galleryPageHero.jpg", width: 1200, height: 630, alt: name }],
        },
      };
    }
  }

  if (collection) {
    const collectionId = parseIdParam(collection);
    const coll = collectionId
      ? await db.collection.findUnique({
          where: { id: collectionId },
          select: {
            title: true,
            titleUk: true,
            coverPhotoUrl: true,
            author: { select: { firstName: true, firstNameUk: true, lastName: true, lastNameUk: true } },
          },
        })
      : null;
    if (coll) {
      const collTitle = isEn ? coll.title : (coll.titleUk ?? coll.title);
      const fName = isEn ? coll.author.firstName : (coll.author.firstNameUk ?? coll.author.firstName);
      const lName = isEn ? coll.author.lastName : (coll.author.lastNameUk ?? coll.author.lastName);
      const authorName = `${fName} ${lName}`.trim();
      const desc = isEn
        ? `Art collection "${collTitle}" by ${authorName}.`
        : `Художня колекція «${collTitle}» автора ${authorName}.`;
      return {
        title: isEn ? `Collection: ${collTitle} — ${authorName}` : `Колекція: ${collTitle} — ${authorName}`,
        description: desc,
        alternates,
        openGraph: {
          title: `Collection: ${collTitle}`,
          description: desc,
          images: coll.coverPhotoUrl
            ? [{ url: coll.coverPhotoUrl, width: 1200, height: 630, alt: collTitle }]
            : [],
        },
      };
    }
  }

  return {
    title: isEn ? "Art Gallery — Original Paintings & Collections" : "Арт-галерея — Оригінальні картини та колекції",
    description: isEn
      ? "Explore curated original paintings and contemporary art collections by Ukrainian artists."
      : "Оригінальні картини, неон-арт та колекції сучасного українського живопису в онлайн-галереї VoytArt.",
    alternates,
    openGraph: {
      title: isEn ? "VoytArt Gallery — Contemporary Paintings" : "VoytArt Gallery — Живопис та сучасне мистецтво",
      description: isEn
        ? "Explore curated original paintings and contemporary art collections by Ukrainian artists."
        : "Оригінальні картини, неон-арт та колекції сучасного українського живопису в онлайн-галереї VoytArt.",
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

export default async function ArtPage({
  params,
  searchParams,
}: {
  params?: Promise<{ locale?: string }>;
  searchParams: Promise<{ artist?: string; collection?: string; neon?: string }>;
}) {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale ?? "uk";
  await checkComingSoonGuard(locale);

  const { artist, collection, neon } = await searchParams;
  const isNeonMode = neon === "true";
  const parsedAuthorId = parseIdParam(artist);
  const selectedCollectionId = parseIdParam(collection);

  const limit = 9;

  // 1. Отримуємо список активних авторів
  const authors = await db.author.findMany({
    where: {
      active: true,
      ...(isNeonMode
        ? {
            paintings: {
              some: { hasNeon: true },
            },
          }
        : {}),
    },
    orderBy: { order: "asc" },
  });

  // 2. Валідуємо, чи існує такий автор серед активних
  const selectedAuthor = parsedAuthorId
    ? authors.find((a) => a.id === parsedAuthorId) ?? null
    : null;
  const selectedAuthorId = selectedAuthor ? selectedAuthor.id : null;
  const isArtistSelected = selectedAuthor !== null;
  const safeArtistParam = selectedAuthor ? String(selectedAuthor.id) : null;

  // 3. Завантажуємо картини та колекції тільки для валідного автора
  const paintingWhere = {
    ...(selectedAuthorId ? { authorId: selectedAuthorId } : { author: { active: true } }),
    ...(selectedCollectionId ? { collectionId: selectedCollectionId } : {}),
    ...(isNeonMode ? { hasNeon: true } : {}),
  };

  const [paintings, totalPaintings, collections] = await Promise.all([
    db.painting.findMany({
      where: paintingWhere,
      include: {
        author: true,
        media: {
          orderBy: { order: "asc" },
        },
      },
      orderBy: { sortOrder: "asc" },
      take: limit,
    }),
    db.painting.count({
      where: paintingWhere,
    }),
    selectedAuthorId
      ? db.collection.findMany({
          where: { authorId: selectedAuthorId },
          orderBy: { title: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const hasMore = paintings.length < totalPaintings;

  // Schema.org ItemList из VisualArtwork — структуровані дані для Rich Snippets
  const paintingsJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: paintings.length,
    itemListElement: paintings.map((p, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "VisualArtwork",
        name: p.title,
        image: p.coverUrl,
        creator: {
          "@type": "Person",
          name: `${p.author.firstName} ${p.author.lastName}`,
        },
        ...(p.description
          ? {
              description: p.description
                .replace(/<[^>]*>/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 300),
            }
          : {}),
        ...(p.year ? { dateCreated: String(p.year) } : {}),
      },
    })),
  };

  return (
    <div
      className={`${styles.wrapper} ${!isArtistSelected ? styles.lockedScroll : ""}`}
      data-neon-mode={isNeonMode ? "true" : undefined}
    >
      <JsonLd schema={paintingsJsonLd} />
      <Suspense fallback={null}>
        <ArtHero
          artistParam={safeArtistParam}
          authors={authors}
        />
      </Suspense>

      <section className={styles.gallery}>
        <div className={styles.galleryHeader}>
          <ArtGalleryTitle
            selectedAuthor={selectedAuthor ? {
              firstName: selectedAuthor.firstName,
              firstNameUk: selectedAuthor.firstNameUk,
              lastName: selectedAuthor.lastName,
              lastNameUk: selectedAuthor.lastNameUk,
            } : null}
            className={styles.galleryTitle}
          />
          <Suspense fallback={null}>
            <NeonToggle />
          </Suspense>
        </div>

        {collections.length > 0 && (
          <CollectionFilter
            collections={collections}
            selectedId={selectedCollectionId}
            artistParam={safeArtistParam}
          />
        )}

        <Suspense fallback={null}>
          <PaintingGrid
            initialPaintings={paintings}
            initialHasMore={hasMore}
            limit={limit}
            artistId={selectedAuthorId}
            collectionId={selectedCollectionId}
          />
        </Suspense>
      </section>
    </div>
  );
}
