import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getPool, sql } from "./db";

const COOKIE_NAME = "cm_session";
const SECRET = process.env.SESSION_SECRET || "coolmate-local-demo-secret";
const MAX_AGE = 60 * 60 * 24 * 30;

export type SessionUser = {
  MaTK: number;
  TenDangNhap: string;
  HoTen: string;
  Email: string;
  TrangThai: string;
  MaKH: number | null;
  MaHang: number | null;
  TenHang: string | null;
  MaNV: number | null;
  MaVaiTro: number | null;
  TenVaiTro: string | null;
  Permissions: string[];
};

function sign(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export async function startSession(maTK: number): Promise<void> {
  const payload = `${maTK}.${Date.now() + MAX_AGE * 1000}`;
  const token = `${payload}.${sign(payload)}`;
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

function readToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const expected = sign(`${id}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now()) return null;
  const maTK = Number(id);
  return Number.isInteger(maTK) && maTK > 0 ? maTK : null;
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const maTK = readToken(token);
  if (!maTK) return null;

  const pool = await getPool();
  const result = await pool
    .request()
    .input("id", sql.Int, maTK)
    .query(`
      SELECT tk.MaTK, tk.TenDangNhap, tk.Email, tk.TrangThai,
             tk.Ho, tk.TenDem, tk.Ten,
             kh.MaKH, kh.MaHang, htv.TenHang,
             nv.MaNV, nv.MaVaiTro, vt.TenVaiTro
      FROM dbo.TaiKhoan AS tk
      LEFT JOIN dbo.KhachHang AS kh ON kh.MaKH = tk.MaTK
      LEFT JOIN dbo.HangThanhVien AS htv ON htv.MaHang = kh.MaHang
      LEFT JOIN dbo.NhanVien AS nv ON nv.MaNV = tk.MaTK
      LEFT JOIN dbo.VaiTro AS vt ON vt.MaVaiTro = nv.MaVaiTro
      WHERE tk.MaTK = @id`);

  const row = result.recordset[0];
  if (!row || row.TrangThai === "BI_KHOA") return null;

  let permissions: string[] = [];
  if (row.MaNV) {
    const perms = await pool
      .request()
      .input("maVaiTro", sql.Int, row.MaVaiTro)
      .query(`
        SELECT q.TenQuyen
        FROM dbo.CoQuyen AS cq
        JOIN dbo.QuyenHan AS q ON q.MaQuyen = cq.MaQuyen
        WHERE cq.MaVaiTro = @maVaiTro`);
    permissions = perms.recordset.map((r: { TenQuyen: string }) => r.TenQuyen);
  }

  return {
    MaTK: row.MaTK,
    TenDangNhap: row.TenDangNhap,
    HoTen: [row.Ho, row.TenDem, row.Ten].filter(Boolean).join(" "),
    Email: row.Email,
    TrangThai: row.TrangThai,
    MaKH: row.MaKH ?? null,
    MaHang: row.MaHang ?? null,
    TenHang: row.TenHang ?? null,
    MaNV: row.MaNV ?? null,
    MaVaiTro: row.MaVaiTro ?? null,
    TenVaiTro: row.TenVaiTro ?? null,
    Permissions: permissions,
  };
});

export async function requireCustomer(): Promise<SessionUser & { MaKH: number }> {
  const user = await getSessionUser();
  if (!user || !user.MaKH) redirect("/login?next=/account");
  return user as SessionUser & { MaKH: number };
}

export async function requireStaff(): Promise<SessionUser & { MaNV: number }> {
  const user = await getSessionUser();
  if (!user || !user.MaNV) redirect("/login?next=/admin");
  return user as SessionUser & { MaNV: number };
}

export function can(user: SessionUser, permission: string): boolean {
  return user.Permissions.includes(permission);
}

export function requirePermission(user: SessionUser, permission: string): void {
  if (!can(user, permission)) {
    redirect("/admin?denied=1");
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
