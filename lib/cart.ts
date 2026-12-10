import { cookies } from "next/headers";
import { getSessionUser } from "./auth";
import { getPool, sql } from "./db";
import { SHIPPING_FEE } from "./constants";

const CART_COOKIE = "cm_cart";

export type CartLine = {
  MaSP: number;
  STTPB: number;
  SoLuong: number;
  TenSP: string;
  SKU: string;
  KichCo: string;
  MauSac: string;
  GiaBan: number;
  GiaNiemYet: number;
  KhaDung: number;
  HinhAnh: string | null;
};

type GuestItem = { s: number; t: number; q: number };

async function readGuestCart(): Promise<GuestItem[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x) =>
          x &&
          Number.isInteger(x.s) &&
          Number.isInteger(x.t) &&
          Number.isInteger(x.q) &&
          x.q > 0
      )
      .map((x) => ({ s: x.s, t: x.t, q: Math.min(x.q, 99) }));
  } catch {
    return [];
  }
}

async function writeGuestCart(items: GuestItem[]): Promise<void> {
  const jar = await cookies();
  if (items.length === 0) {
    jar.delete(CART_COOKIE);
    return;
  }
  jar.set(CART_COOKIE, JSON.stringify(items), {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

async function variantInfo(maSP: number, sttp: number): Promise<CartLine | null> {
  const pool = await getPool();
  const result = await pool
    .request()
    .input("sp", sql.Int, maSP)
    .input("stt", sql.Int, sttp)
    .query(`
      SELECT pb.MaSP, pb.STT AS STTPB, pb.SKU, pb.KichCo, pb.MauSac, pb.GiaBan,
             sp.TenSP, sp.GiaNiemYet, sp.TrangThai AS TrangThaiSP, pb.TrangThai AS TrangThaiPB,
             ISNULL(tk.SoLuongHienCo - tk.SoLuongDangGiu, 0) AS KhaDung,
             (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham WHERE MaSP = pb.MaSP ORDER BY ThuTu) AS HinhAnh
      FROM dbo.PhienBanSanPham AS pb
      JOIN dbo.SanPham AS sp ON sp.MaSP = pb.MaSP
      LEFT JOIN dbo.TonKho AS tk ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
      WHERE pb.MaSP = @sp AND pb.STT = @stt`);
  const row = result.recordset[0];
  if (!row) return null;
  if (row.TrangThaiSP !== "DANG_BAN" || row.TrangThaiPB !== "DANG_BAN") return null;
  return row as CartLine;
}

export async function getCartLines(): Promise<CartLine[]> {
  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .query(`
        SELECT ct.MaSP, ct.STTPB, ct.SoLuongMua AS SoLuong,
               sp.TenSP, pb.SKU, pb.KichCo, pb.MauSac, pb.GiaBan, sp.GiaNiemYet,
               ISNULL(tk.SoLuongHienCo - tk.SoLuongDangGiu, 0) AS KhaDung,
               (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham WHERE MaSP = ct.MaSP ORDER BY ThuTu) AS HinhAnh
        FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        JOIN dbo.SanPham AS sp ON sp.MaSP = ct.MaSP
        JOIN dbo.PhienBanSanPham AS pb ON pb.MaSP = ct.MaSP AND pb.STT = ct.STTPB
        LEFT JOIN dbo.TonKho AS tk ON tk.MaSP = ct.MaSP AND tk.STTPB = ct.STTPB
        WHERE gh.MaKH = @kh
        ORDER BY ct.STT`);
    return result.recordset as CartLine[];
  }

  const guest = await readGuestCart();
  const lines = await Promise.all(guest.map((g) => variantInfo(g.s, g.t)));
  return lines
    .map((line, i) => (line ? { ...line, SoLuong: guest[i].q } : null))
    .filter((line): line is CartLine => line !== null);
}

export function cartTotals(lines: CartLine[]) {
  const goods = lines.reduce((sum, l) => sum + Number(l.GiaBan) * l.SoLuong, 0);
  const shipping = lines.length > 0 ? SHIPPING_FEE : 0;
  return { goods, shipping, total: goods + shipping, count: lines.reduce((s, l) => s + l.SoLuong, 0) };
}

export async function getCartCount(): Promise<number> {
  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .query(`
        SELECT ISNULL(SUM(ct.SoLuongMua), 0) AS count
        FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        WHERE gh.MaKH = @kh`);
    return Number(result.recordset[0]?.count || 0);
  }
  return (await readGuestCart()).reduce((sum, x) => sum + x.q, 0);
}

async function ensureCartId(maKH: number): Promise<number> {
  const pool = await getPool();
  const existing = await pool
    .request()
    .input("kh", sql.Int, maKH)
    .query("SELECT MaGio FROM dbo.GioHang WHERE MaKH = @kh");
  if (existing.recordset[0]) return existing.recordset[0].MaGio;

  const next = await pool
    .request()
    .input("kh", sql.Int, maKH)
    .query(`
      DECLARE @id INT = (SELECT ISNULL(MAX(MaGio), 0) + 1 FROM dbo.GioHang WITH (UPDLOCK, HOLDLOCK));
      INSERT INTO dbo.GioHang (MaGio, MaKH) VALUES (@id, @kh);
      SELECT @id AS MaGio;`);
  return next.recordset[0].MaGio;
}

export async function addToCart(maSP: number, sttp: number, quantity: number): Promise<void> {
  const qty = Math.max(1, Math.min(99, Math.floor(quantity)));
  const variant = await variantInfo(maSP, sttp);
  if (!variant) throw new Error("Phiên bản sản phẩm không còn bán.");
  if (variant.KhaDung <= 0) throw new Error("Sản phẩm đã hết hàng.");

  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    const maGio = await ensureCartId(user.MaKH);
    const current = await pool
      .request()
      .input("gio", sql.Int, maGio)
      .input("sp", sql.Int, maSP)
      .input("stt", sql.Int, sttp)
      .query(`
        SELECT STT, SoLuongMua FROM dbo.ChiTietGioHang
        WHERE MaGio = @gio AND MaSP = @sp AND STTPB = @stt`);
    const row = current.recordset[0];
    const nextQty = (row ? Number(row.SoLuongMua) : 0) + qty;
    if (nextQty > variant.KhaDung) {
      throw new Error(`Chỉ còn ${variant.KhaDung} sản phẩm khả dụng.`);
    }
    if (row) {
      await pool
        .request()
        .input("gio", sql.Int, maGio)
        .input("stt", sql.Int, row.STT)
        .input("qty", sql.Int, nextQty)
        .query("UPDATE dbo.ChiTietGioHang SET SoLuongMua = @qty WHERE MaGio = @gio AND STT = @stt");
    } else {
      await pool
        .request()
        .input("gio", sql.Int, maGio)
        .input("sp", sql.Int, maSP)
        .input("stt", sql.Int, sttp)
        .input("qty", sql.Int, qty)
        .query(`
          DECLARE @rowStt INT = (SELECT ISNULL(MAX(STT), 0) + 1 FROM dbo.ChiTietGioHang WHERE MaGio = @gio);
          INSERT INTO dbo.ChiTietGioHang (MaGio, STT, MaSP, STTPB, SoLuongMua)
          VALUES (@gio, @rowStt, @sp, @stt, @qty);`);
    }
    await pool
      .request()
      .input("gio", sql.Int, maGio)
      .query("UPDATE dbo.GioHang SET ThoiDiemCapNhat = SYSDATETIME() WHERE MaGio = @gio");
    return;
  }

  const guest = await readGuestCart();
  const found = guest.find((g) => g.s === maSP && g.t === sttp);
  const nextQty = (found?.q || 0) + qty;
  if (nextQty > variant.KhaDung) {
    throw new Error(`Chỉ còn ${variant.KhaDung} sản phẩm khả dụng.`);
  }
  if (found) found.q = nextQty;
  else guest.push({ s: maSP, t: sttp, q: qty });
  await writeGuestCart(guest);
}

export async function updateCartLine(maSP: number, sttp: number, quantity: number): Promise<void> {
  const qty = Math.floor(quantity);
  if (qty <= 0) return removeCartLine(maSP, sttp);

  const variant = await variantInfo(maSP, sttp);
  if (!variant) throw new Error("Phiên bản sản phẩm không còn bán.");
  if (qty > variant.KhaDung) throw new Error(`Chỉ còn ${variant.KhaDung} sản phẩm khả dụng.`);

  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .input("sp", sql.Int, maSP)
      .input("stt", sql.Int, sttp)
      .input("qty", sql.Int, Math.min(qty, 99))
      .query(`
        UPDATE ct SET SoLuongMua = @qty
        FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        WHERE gh.MaKH = @kh AND ct.MaSP = @sp AND ct.STTPB = @stt`);
    return;
  }

  const guest = await readGuestCart();
  const found = guest.find((g) => g.s === maSP && g.t === sttp);
  if (found) found.q = Math.min(qty, 99);
  await writeGuestCart(guest);
}

export async function removeCartLine(maSP: number, sttp: number): Promise<void> {
  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .input("sp", sql.Int, maSP)
      .input("stt", sql.Int, sttp)
      .query(`
        DELETE ct FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        WHERE gh.MaKH = @kh AND ct.MaSP = @sp AND ct.STTPB = @stt`);
    return;
  }
  const guest = await readGuestCart();
  await writeGuestCart(guest.filter((g) => !(g.s === maSP && g.t === sttp)));
}

export async function clearCart(): Promise<void> {
  const user = await getSessionUser();
  if (user?.MaKH) {
    const pool = await getPool();
    await pool
      .request()
      .input("kh", sql.Int, user.MaKH)
      .query(`
        DELETE ct FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        WHERE gh.MaKH = @kh`);
  }
  await writeGuestCart([]);
}

export async function mergeGuestCart(maKH: number): Promise<void> {
  const guest = await readGuestCart();
  if (guest.length === 0) return;

  const pool = await getPool();
  const maGio = await ensureCartId(maKH);
  for (const item of guest) {
    const variant = await variantInfo(item.s, item.t);
    if (!variant || variant.KhaDung <= 0) continue;
    const current = await pool
      .request()
      .input("gio", sql.Int, maGio)
      .input("sp", sql.Int, item.s)
      .input("stt", sql.Int, item.t)
      .query("SELECT STT, SoLuongMua FROM dbo.ChiTietGioHang WHERE MaGio = @gio AND MaSP = @sp AND STTPB = @stt");
    const row = current.recordset[0];
    const qty = Math.min((row ? Number(row.SoLuongMua) : 0) + item.q, variant.KhaDung, 99);
    if (row) {
      await pool
        .request()
        .input("gio", sql.Int, maGio)
        .input("stt", sql.Int, row.STT)
        .input("qty", sql.Int, qty)
        .query("UPDATE dbo.ChiTietGioHang SET SoLuongMua = @qty WHERE MaGio = @gio AND STT = @stt");
    } else {
      await pool
        .request()
        .input("gio", sql.Int, maGio)
        .input("sp", sql.Int, item.s)
        .input("stt", sql.Int, item.t)
        .input("qty", sql.Int, qty)
        .query(`
          DECLARE @rowStt INT = (SELECT ISNULL(MAX(STT), 0) + 1 FROM dbo.ChiTietGioHang WHERE MaGio = @gio);
          INSERT INTO dbo.ChiTietGioHang (MaGio, STT, MaSP, STTPB, SoLuongMua)
          VALUES (@gio, @rowStt, @sp, @stt, @qty);`);
    }
  }
  await writeGuestCart([]);
}
