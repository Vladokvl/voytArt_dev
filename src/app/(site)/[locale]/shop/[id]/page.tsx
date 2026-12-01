import { db } from "~/lib/db";
import { notFound } from "next/navigation";
import { type Metadata } from "next";
import { cache } from "react";
import { plainProduct } from "~/lib/plain-product";
import { checkComingSoonGuard } from "~/lib/site-settings";
import JsonLd from "~/components/seo/JsonLd";
import { siteUrl } from "~/lib/site-url";
import { parseIdParam } from "~/lib/parse-id";
import ProductView from "./_ProductView";

type Props = {
  params: Promise<{ id: string; locale?: string }>;
};

const getProduct = cache(async (productId: number) => {
  return db.product.findUnique({
    where: { id: productId },
    include: {
      author: true,
      category: true,
      images: { orderBy: { order: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
  });
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale = "uk" } = await params;
  const isEn = locale === "en";
  const numericId = parseIdParam(id);
  if (!numericId) {
    return { title: isEn ? "Product Not Found | VoytArt Store" : "Товар не знайдено | VoytArt Store" };
  }

  const product = await getProduct(numericId);

  if (!product?.isActive || !product.author?.active) {
    return { title: isEn ? "Product Not Found | VoytArt Store" : "Товар не знайдено | VoytArt Store" };
  }

  const localizedTitle = isEn ? product.title : (product.titleUk ?? product.title);
  const authorFirst = isEn ? product.author.firstName : (product.author.firstNameUk ?? product.author.firstName);
  const authorLast = isEn ? product.author.lastName : (product.author.lastNameUk ?? product.author.lastName);
  const artistName = `${authorFirst} ${authorLast}`.trim();

  const localizedCategory = isEn ? product.category.name : (product.category.nameUk ?? product.category.name);
  const rawDesc = isEn ? product.description : (product.descriptionUk ?? product.description);
  const cleanDescription = rawDesc
    ? rawDesc.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160)
    : `${localizedTitle} by ${artistName}. Exclusive Ukrainian contemporary art edition.`;

  const ogDescription = `${Number(product.price)} € · ${localizedCategory} · ${cleanDescription}`;

  return {
    title: `${localizedTitle} by ${artistName}`,
    description: ogDescription,
    alternates: {
      canonical: `${siteUrl}/${locale}/shop/${product.id}`,
      languages: {
        "en-US": `${siteUrl}/en/shop/${product.id}`,
        "uk-UA": `${siteUrl}/uk/shop/${product.id}`,
      },
    },
    openGraph: {
      title: `${localizedTitle} — ${artistName}`,
      description: ogDescription,
      type: "article",
      images: product.coverUrl
        ? [
            {
              url: product.coverUrl,
              width: 1000,
              height: 1000,
              alt: `${localizedTitle} by ${artistName}`,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${localizedTitle} — ${artistName}`,
      description: ogDescription,
      images: product.coverUrl ? [product.coverUrl] : [],
    },
  };
}

export const revalidate = 60;

export default async function ProductDetailPage({ params }: Props) {
  const { id, locale = "uk" } = await params;
  await checkComingSoonGuard(locale);

  const productId = parseIdParam(id);
  if (!productId) {
    notFound();
  }

  const product = await getProduct(productId);

  if (!product?.isActive || !product.author?.active) {
    notFound();
  }

  // 3-Tier Recommendation Algorithm (Category -> Author -> Top Active Products)
  const sameCategoryProducts = await db.product.findMany({
    where: {
      id: { not: productId },
      categoryId: product.categoryId,
      isActive: true,
      author: { active: true },
    },
    take: 4,
    include: {
      author: true,
      category: true,
      images: { orderBy: { order: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });

  let relatedProducts = [...sameCategoryProducts];

  // Tier 2: Fill remaining slots with same author products
  if (relatedProducts.length < 4) {
    const existingIds = [productId, ...relatedProducts.map((p) => p.id)];
    const sameAuthorProducts = await db.product.findMany({
      where: {
        id: { notIn: existingIds },
        authorId: product.authorId,
        isActive: true,
        author: { active: true },
      },
      take: 4 - relatedProducts.length,
      include: {
        author: true,
        category: true,
        images: { orderBy: { order: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
    });
    relatedProducts = [...relatedProducts, ...sameAuthorProducts];
  }

  // Tier 3: Fallback with general active products
  if (relatedProducts.length < 4) {
    const existingIds = [productId, ...relatedProducts.map((p) => p.id)];
    const fallbackProducts = await db.product.findMany({
      where: {
        id: { notIn: existingIds },
        isActive: true,
        author: { active: true },
      },
      take: 4 - relatedProducts.length,
      include: {
        author: true,
        category: true,
        images: { orderBy: { order: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { sortOrder: "asc" },
    });
    relatedProducts = [...relatedProducts, ...fallbackProducts];
  }

  // Schema.org Product + Offer — структуровані дані для Rich Snippets
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: [product.coverUrl, ...product.images.map((i) => i.url)].filter(Boolean),
    description:
      product.description != null && product.description.trim() !== ""
        ? product.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)
        : `${product.title} by ${product.author.firstName} ${product.author.lastName}.`,
    category: product.category.name,
    brand: { "@type": "Brand", name: "VoytArt Gallery" },
    ...(product.stock > 0
      ? {
          offers: {
            "@type": "Offer",
            url: `${siteUrl}/shop/${product.id}`,
            priceCurrency: "EUR",
            price: Number(product.price).toFixed(2),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd schema={productJsonLd} />
      <ProductView
        product={plainProduct(product)}
        relatedProducts={relatedProducts.map(plainProduct)}
      />
    </>
  );
}
