import { Suspense } from "react";
import { db } from "~/lib/db";
import { plainProduct } from "~/lib/plain-product";
import { checkComingSoonGuard } from "~/lib/site-settings";
import { siteUrl } from "~/lib/site-url";
import ShopStorefront from "./_ShopStorefront";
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
    title: isEn ? "Store — Curated Editions & Apparel" : "Магазин — Лімітований мерч та арт-дропи",
    description: isEn
      ? "Explore exclusive prints, limited edition streetwear, and collectible design objects crafted by Ukrainian contemporary artists."
      : "Ексклюзивні арт-принти, лімітований одяг та колекційні предмети від сучасних українських митців.",
    alternates: {
      canonical: `${siteUrl}/${locale}/shop`,
      languages: {
        "en-US": `${siteUrl}/en/shop`,
        "uk-UA": `${siteUrl}/uk/shop`,
      },
    },
    openGraph: {
      title: isEn
        ? "VoytArt Store — Curated Art Editions & Apparel"
        : "VoytArt Store — Лімітовані арт-видання та одяг",
      description: isEn
        ? "Exclusive art prints, limited apparel, and collectibles by contemporary Ukrainian artists."
        : "Ексклюзивні арт-принти, лімітований одяг та колекційні предмети від сучасних українських художників.",
      images: [
        {
          url: "/pagesImages/galleryPageHero.jpg",
          width: 1200,
          height: 630,
          alt: "VoytArt Store",
        },
      ],
    },
  };
};

export const revalidate = 60;

export default async function ShopPage({
  params,
}: {
  params?: Promise<{ locale?: string }>;
}) {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale ?? "uk";
  await checkComingSoonGuard(locale);

  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { isActive: true, author: { active: true } },
      include: {
        images: { orderBy: { order: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
        author: {
          select: { id: true, firstName: true, firstNameUk: true, lastName: true, lastNameUk: true },
        },
        category: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    db.category.findMany({
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <Suspense fallback={null}>
      <ShopStorefront
        initialProducts={products.map(plainProduct)}
        categories={categories}
      />
    </Suspense>
  );
}
