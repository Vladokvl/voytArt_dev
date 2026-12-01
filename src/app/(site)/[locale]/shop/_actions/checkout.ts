"use server";

import { z } from "zod";
import { db } from "~/lib/db";
import { revalidatePath } from "next/cache";
import { headers, cookies } from "next/headers";
import crypto from "crypto";
import { rateLimit, getClientIp } from "~/lib/rate-limit";
import { getCachedSiteSettings } from "~/lib/site-settings";
import { isValidPreviewToken } from "~/lib/preview";
import {
  sendOrderNotificationEmail,
  sendCustomerOrderConfirmationEmail,
} from "~/lib/email/resend";

const cartItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable().optional(),
  quantity: z.number().int().positive().max(999),
});

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^\+?[0-9\s\-()]{7,20}$/, "Невірний формат телефону"),
  customerEmail: z.string().trim().email().max(200),
  deliveryCity: z.string().trim().min(2).max(100),
  deliveryAddress: z.string().trim().min(3).max(300),
  comment: z.string().trim().max(1000).optional(),
  locale: z.enum(["en", "uk"]).default("uk"),
  items: z.array(cartItemSchema).min(1).max(50),
  website: z.string().optional(),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;

/** Надійний номер замовлення: 8 hex-символів з CSPRNG замість ~900 комбінацій timestamp. */
function generateOrderNumber(): string {
  return `VA-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function createOrderAction(data: CheckoutInput): Promise<{
  success: boolean;
  orderNumber?: string;
  error?: string;
}> {
  // 1. Rate-limit: максимум 5 замовлень за 5 хвилин на IP
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const rl = rateLimit(`checkout:${ip}`, { limit: 5, windowMs: 5 * 60 * 1000 });
  if (!rl.allowed) {
    return { success: false, error: "Забагато спроб оформлення. Спробуйте пізніше." };
  }

  // 1.5. Режим Coming Soon: якщо активний, дозволяємо чекаут лише з валідним preview-токеном
  const settings = await getCachedSiteSettings();
  if (settings.comingSoonMode) {
    const cookieStore = await cookies();
    const isPreview = isValidPreviewToken(cookieStore.get("voytart_preview")?.value);
    if (!isPreview) {
      return { success: false, error: "Магазин наразі недоступний (режим очікування)." };
    }
  }

  // 2. Валідація вхідних даних на сервері
  const parsed = checkoutSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: "Будь ласка, перевірте правильність заповнення полів" };
  }
  const input = parsed.data;

  // Honeypot check: спам-боти заповнюють невидиме поле website
  if (input.website && input.website.trim().length > 0) {
    return { success: true, orderNumber: generateOrderNumber() };
  }

  try {
    const order = await db.$transaction(async (tx) => {
      // 2. Отримуємо свіжі дані продуктів НА СЕРВЕРІ — цінам з клієнта не довіряємо
      const products = await tx.product.findMany({
        where: { id: { in: input.items.map((i) => i.productId) }, isActive: true, author: { active: true } },
        include: { variants: true },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      type PricedItem = {
        productId: number;
        variantId: number | null;
        title: string;
        variantTitle: string | null;
        price: number;
        quantity: number;
      };

      const pricedItems: PricedItem[] = [];
      for (const item of input.items) {
        const product = productMap.get(item.productId);
        if (!product) throw new Error(`PRODUCT_UNAVAILABLE:${item.productId}`);

        const isEn = input.locale === "en";
        const itemTitle = isEn ? product.title : (product.titleUk ?? product.title);
        let unitPrice = Number(product.price);
        let variantTitle: string | null = null;
        let variantId: number | null = null;

        if (product.variants.length > 0 && !item.variantId) {
          throw new Error(`VARIANT_REQUIRED:${itemTitle}`);
        }

        if (item.variantId) {
          const variant = product.variants.find((v) => v.id === item.variantId);
          if (!variant) throw new Error(`VARIANT_UNAVAILABLE:${item.variantId}`);
          unitPrice = variant.price !== null ? Number(variant.price) : unitPrice;
          variantTitle = isEn ? variant.title : (variant.titleUk ?? variant.title);
          variantId = variant.id;
        }

        // 3. Перевірка стоку перед декрементом
        const availableStock =
          variantId !== null
            ? (product.variants.find((v) => v.id === variantId)?.stock ?? 0)
            : product.stock;
        if (availableStock < item.quantity) {
          throw new Error(`OUT_OF_STOCK:${itemTitle}`);
        }

        pricedItems.push({
          productId: item.productId,
          variantId,
          title: itemTitle,
          variantTitle,
          price: unitPrice,
          quantity: item.quantity,
        });
      }

      const totalAmount = pricedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

      // 4. Створення замовлення з retry на колізію orderNumber
      let newOrder: { id: number; orderNumber: string } | null = null;
      for (let attempt = 0; attempt < 3 && !newOrder; attempt++) {
        try {
          newOrder = await tx.order.create({
            data: {
              orderNumber: generateOrderNumber(),
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              customerEmail: input.customerEmail,
              deliveryCity: input.deliveryCity,
              deliveryAddress: input.deliveryAddress,
              comment: input.comment ?? null,
              locale: input.locale,
              totalAmount,
              status: "NEW",
              paymentMethod: "COD",
              items: {
                create: pricedItems.map((item) => ({
                  productId: item.productId,
                  variantId: item.variantId,
                  title: item.title,
                  variantTitle: item.variantTitle,
                  price: item.price,
                  quantity: item.quantity,
                })),
              },
            },
          });
        } catch (err) {
          const code = (err as { code?: string }).code;
          if (code === "P2002" && attempt < 2) continue; // unique constraint → новий номер
          throw err;
        }
      }
      if (!newOrder) throw new Error("ORDER_NUMBER_EXHAUSTED");

      // 5. Атомарний декремент стоків: updateMany з where stock >= qty гарантує,
      // що запас ніколи не піде в мінус (0 оновлених рядків = недостатньо стоку)
      for (const item of pricedItems) {
        if (item.variantId) {
          const res = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (res.count === 0) throw new Error(`OUT_OF_STOCK:${item.title}`);
        }
        const resProduct = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (resProduct.count === 0) throw new Error(`OUT_OF_STOCK:${item.title}`);
      }

      return newOrder;
    });

    // Сповіщення на email адміністратора (не блокує відповідь клієнту)
    void sendOrderNotificationEmail(order.id).catch((e) =>
      console.error("Order notification email dispatch failed:", e)
    );

    // Підтвердження замовлення для клієнта мовою замовлення (UK/EN)
    void sendCustomerOrderConfirmationEmail(order.id).catch((e) =>
      console.error("Customer confirmation email dispatch failed:", e)
    );

    revalidatePath("/admin/orders");
    revalidatePath("/shop");
    return { success: true, orderNumber: order.orderNumber };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("OUT_OF_STOCK:")) {
      return { success: false, error: `На жаль, «${msg.split(":")[1]}» — недостатньо на складі` };
    }
    if (msg.startsWith("VARIANT_REQUIRED:")) {
      return { success: false, error: `Будь ласка, оберіть варіант товару для «${msg.split(":")[1]}»` };
    }
    if (msg.includes("UNAVAILABLE")) {
      return { success: false, error: "Деякі товари більше недоступні. Оновіть кошик." };
    }
    console.error("Order creation error:", err);
    return { success: false, error: "Не вдалося зберегти замовлення. Спробуйте пізніше." };
  }
}
