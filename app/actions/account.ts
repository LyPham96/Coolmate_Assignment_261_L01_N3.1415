"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getPool, sql } from "@/lib/db";

async function requireLogin(next: string) {
  const user = await getSessionUser();
  if (!user || !user.MaKH) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function toggleWishlistAction(formData: FormData): Promise<void> {
  const maSP = Number(formData.get("maSP"));
  const back = String(formData.get("back") || `/products/${maSP}`);
  const user = await requireLogin(back);
  if (!Number.isInteger(maSP)) redirect(back);

  const pool = await getPool();
  const existing = await pool
    .request()
    .input("kh", sql.Int, user.MaKH)
    .input("sp", sql.Int, maSP)
    .query("SELECT 1 AS ok FROM dbo.YeuThich WHERE MaKH = @kh AND MaSP = @sp");

  if (existing.recordset.length > 0) {
    await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .input("sp", sql.Int, maSP)
      .query("DELETE FROM dbo.YeuThich WHERE MaKH = @kh AND MaSP = @sp");
  } else {
    await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .input("sp", sql.Int, maSP)
      .query("INSERT INTO dbo.YeuThich (MaKH, MaSP) VALUES (@kh, @sp)");
  }
  revalidatePath(back);
  revalidatePath("/account/wishlist");
  revalidatePath("/", "layout");
  redirect(`${back}?wish=${existing.recordset.length > 0 ? "removed" : "added"}`);
}

export async function saveDiscountAction(formData: FormData): Promise<void> {
  const maGG = Number(formData.get("maGG"));
  const user = await requireLogin("/account/wallet");
  if (!Number.isInteger(maGG)) redirect("/account/wallet");

  const pool = await getPool();
  await pool
    .request()
    .input("kh", sql.Int, user.MaKH)
    .input("gg", sql.Int, maGG)
    .query(`
      IF NOT EXISTS (SELECT 1 FROM dbo.LuuMa WHERE MaKH = @kh AND MaGG = @gg)
        INSERT INTO dbo.LuuMa (MaKH, MaGG) VALUES (@kh, @gg)`);
  revalidatePath("/account/wallet");
  redirect("/account/wallet?ok=1");
}

export async function removeSavedDiscountAction(formData: FormData): Promise<void> {
  const maGG = Number(formData.get("maGG"));
  const user = await requireLogin("/account/wallet");
  const pool = await getPool();
  await pool
    .request()
    .input("kh", sql.Int, user.MaKH)
    .input("gg", sql.Int, maGG)
    .query("DELETE FROM dbo.LuuMa WHERE MaKH = @kh AND MaGG = @gg");
  revalidatePath("/account/wallet");
  redirect("/account/wallet");
}
