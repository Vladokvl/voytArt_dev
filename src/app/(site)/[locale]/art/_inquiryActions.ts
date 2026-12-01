"use server";

import { z } from "zod";
import { db } from "~/lib/db";
import { revalidatePath } from "next/cache";
import { headers, cookies } from "next/headers";
import crypto from "crypto";
import { rateLimit, getClientIp } from "~/lib/rate-limit";
import { sendInquiryNotificationEmail } from "~/lib/email/resend";
import { getCachedSiteSettings } from "~/lib/site-settings";
import { isValidPreviewToken } from "~/lib/preview";

const createInquirySchema = z.object({
  paintingId: z.number().int().positive(),
  customerName: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(100),
  customerContact: z.string().trim().min(3, "Вкажіть валідний контакт").max(150),
  preferredContact: z.enum(["TELEGRAM", "PHONE", "WHATSAPP", "EMAIL"]).default("TELEGRAM"),
  message: z.string().trim().max(1000, "Повідомлення не може перевищувати 1000 символів").optional(),
  locale: z.enum(["en", "uk"]).default("uk"),
  website: z.string().optional(),
});

export type CreateInquiryInput = z.input<typeof createInquirySchema>;

export async function createPaintingInquiryAction(input: CreateInquiryInput) {
  try {
    // 1. Rate-limit: максимум 5 запитів за 10 хвилин на IP
    const headerList = await headers();
    const ip = getClientIp(headerList);
    const rl = rateLimit(`inquiry:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });
    if (!rl.allowed) {
      return { success: false, error: "Забагато запитів. Спробуйте пізніше." };
    }

    // 2. Coming Soon guard
    const settings = await getCachedSiteSettings();
    if (settings.comingSoonMode) {
      const cookieStore = await cookies();
      const isPreview = isValidPreviewToken(cookieStore.get("voytart_preview")?.value);
      if (!isPreview) {
        return { success: false, error: "Прийом запитів наразі закрито (режим очікування)." };
      }
    }

    // 3. Валідація схеми
    const parsed = createInquirySchema.safeParse(input);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "Будь ласка, перевірте правильність заповнення полів";
      return { success: false, error: firstError };
    }
    const data = parsed.data;

    // Honeypot check: спам-боти заповнюють невидиме поле website
    if (data.website && data.website.trim().length > 0) {
      return {
        success: true,
        inquiryNumber: `#INQ-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        inquiryId: 0,
      };
    }

    // 4. Перевірка картини та її доступності
    const painting = await db.painting.findUnique({
      where: { id: data.paintingId },
      include: { author: true },
    });

    if (!painting?.isForSale) {
      return { success: false, error: "Ця картина наразі недоступна для запитів" };
    }

    // Надійний номер запиту: 4 байти CSPRNG (~4.3 млрд варіантів, замість 65536
    // при 2 байтах) + retry на колізію unique-поля
    let inquiry: { inquiryNumber: string; id: number } | null = null;
    for (let attempt = 0; attempt < 3 && !inquiry; attempt++) {
      const inquiryNumber = `#INQ-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      try {
        inquiry = await db.paintingInquiry.create({
          data: {
            inquiryNumber,
            paintingId: data.paintingId,
            customerName: data.customerName,
            customerContact: data.customerContact,
            preferredContact: data.preferredContact,
            message: data.message ?? null,
            locale: data.locale,
            status: "NEW",
          },
        });
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === "P2002" && attempt < 2) continue;
        throw err;
      }
    }
    if (!inquiry) throw new Error("INQUIRY_NUMBER_EXHAUSTED");

    // Сповіщення на email адміністратора (не блокує відповідь клієнту)
    void sendInquiryNotificationEmail(inquiry.id).catch((e) =>
      console.error("Inquiry notification email dispatch failed:", e)
    );

    revalidatePath("/admin/inquiries");

    return {
      success: true,
      inquiryNumber: inquiry.inquiryNumber,
      inquiryId: inquiry.id,
    };
  } catch (error) {
    console.error("Failed to create painting inquiry:", error);
    return { success: false, error: "Не вдалося надіслати запит. Спробуйте ще раз або напишіть нам у Telegram." };
  }
}
