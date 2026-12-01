"use server";

import { db } from "~/lib/db";
import { revalidatePath } from "next/cache";
import { type OrderStatus } from "~/../generated/prisma";
import { requireAdmin } from "~/lib/admin-guard";

export async function updateOrderStatusAction(orderId: number, status: OrderStatus) {
  await requireAdmin();
  try {
    await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) return;

      const wasCancelled = order.status === "CANCELLED";
      const willBeCancelled = status === "CANCELLED";

      if (!wasCancelled && willBeCancelled) {
        // Відновлюємо залишки на складі при скасуванні
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
          if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      } else if (wasCancelled && !willBeCancelled) {
        // Повторне списання зі складу при відновленні замовлення
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { decrement: item.quantity } },
            });
          }
          if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { decrement: item.quantity } },
            });
          }
        }
      }

      await tx.order.update({
        where: { id: orderId },
        data: { status },
      });
    });
  } catch (err) {
    console.error("Помилка оновлення статусу замовлення:", err);
  }
  revalidatePath("/admin/orders");
  revalidatePath("/shop");
}

export async function deleteOrderAction(orderId: number) {
  await requireAdmin();
  try {
    await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) return;

      // Якщо замовлення не було скасоване до видалення, повертаємо товари на склад
      if (order.status !== "CANCELLED") {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
          if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }

      await tx.order.delete({
        where: { id: orderId },
      });
    });
  } catch (err) {
    console.error("Помилка видалення замовлення:", err);
  }
  revalidatePath("/admin/orders");
  revalidatePath("/shop");
}
