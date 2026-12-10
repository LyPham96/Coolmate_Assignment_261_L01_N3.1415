"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { addToCart, removeCartLine, updateCartLine } from "@/lib/cart";

export async function addToCartAction(formData: FormData): Promise<void> {
  const maSP = Number(formData.get("maSP"));
  const sttp = Number(formData.get("sttp"));
  const quantity = Number(formData.get("quantity") || 1);

  if (!Number.isInteger(maSP) || !Number.isInteger(sttp)) {
    redirect("/products?error=" + encodeURIComponent("Sản phẩm không hợp lệ."));
  }

  try {
    await addToCart(maSP, sttp, quantity);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể thêm vào giỏ hàng.";
    redirect(`/products/${maSP}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  redirect(`/products/${maSP}?added=1`);
}

export async function updateCartAction(formData: FormData): Promise<void> {
  const maSP = Number(formData.get("maSP"));
  const sttp = Number(formData.get("sttp"));
  const quantity = Number(formData.get("quantity"));

  if (Number.isInteger(maSP) && Number.isInteger(sttp)) {
    try {
      await updateCartLine(maSP, sttp, quantity);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể cập nhật giỏ hàng.";
      redirect(`/cart?error=${encodeURIComponent(message)}`);
    }
  }
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  redirect("/cart");
}

export async function removeCartAction(formData: FormData): Promise<void> {
  const maSP = Number(formData.get("maSP"));
  const sttp = Number(formData.get("sttp"));
  if (Number.isInteger(maSP) && Number.isInteger(sttp)) {
    await removeCartLine(maSP, sttp);
  }
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  redirect("/cart");
}
