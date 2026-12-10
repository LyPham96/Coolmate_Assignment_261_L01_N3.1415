"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  endSession,
  getSessionUser,
  hashPassword,
  requireCustomer,
  startSession,
  verifyPassword,
} from "@/lib/auth";
import { getPool, sql } from "@/lib/db";
import { mergeGuestCart } from "@/lib/cart";

function safeNext(value: unknown): string | null {
  const next = String(value || "");
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));

  if (!username || !password) {
    redirect(`/login?error=${encodeURIComponent("Vui lòng nhập đầy đủ thông tin.")}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
  }

  const pool = await getPool();
  const result = await pool
    .request()
    .input("u", sql.VarChar(50), username)
    .query(`
      SELECT tk.MaTK, tk.MatKhau, tk.TrangThai, kh.MaKH, nv.MaNV
      FROM dbo.TaiKhoan AS tk
      LEFT JOIN dbo.KhachHang AS kh ON kh.MaKH = tk.MaTK
      LEFT JOIN dbo.NhanVien AS nv ON nv.MaNV = tk.MaTK
      WHERE tk.TenDangNhap = @u OR tk.Email = @u`);

  const account = result.recordset[0];
  const failUrl = (message: string) =>
    `/login?error=${encodeURIComponent(message)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  if (!account || !verifyPassword(password, account.MatKhau)) {
    redirect(failUrl("Tên đăng nhập hoặc mật khẩu không đúng."));
  }
  if (account.TrangThai === "BI_KHOA") {
    redirect(failUrl("Tài khoản đã bị khóa. Vui lòng liên hệ Coolmate."));
  }

  await startSession(Number(account.MaTK));
  await pool
    .request()
    .input("id", sql.Int, account.MaTK)
    .query("UPDATE dbo.TaiKhoan SET TrangThai = 'ONLINE' WHERE MaTK = @id");

  if (account.MaKH) {
    try {
      await mergeGuestCart(Number(account.MaKH));
    } catch {
      // giỏ khách có thể chứa phiên bản đã ngừng bán, bỏ qua
    }
  }

  revalidatePath("/", "layout");
  if (next) redirect(next);
  redirect(account.MaNV ? "/admin" : "/account");
}

export async function registerAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");
  const ho = String(formData.get("ho") || "").trim();
  const tenDem = String(formData.get("tenDem") || "").trim();
  const ten = String(formData.get("ten") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();

  const fail = (message: string) => redirect(`/register?error=${encodeURIComponent(message)}`);

  if (username.length < 3 || username.length > 50) fail("Tên đăng nhập cần từ 3 đến 50 ký tự.");
  if (password.length < 6) fail("Mật khẩu cần ít nhất 6 ký tự.");
  if (!ho || !ten) fail("Vui lòng nhập họ và tên.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Email không hợp lệ.");
  if (!/^0\d{9,10}$/.test(phone)) fail("Số điện thoại không hợp lệ.");

  const pool = await getPool();
  const exists = await pool
    .request()
    .input("u", sql.VarChar(50), username)
    .input("e", sql.VarChar(120), email)
    .query("SELECT 1 AS ok FROM dbo.TaiKhoan WHERE TenDangNhap = @u OR Email = @e");
  if (exists.recordset.length > 0) fail("Tên đăng nhập hoặc email đã được sử dụng.");

  const transaction = new sql.Transaction(pool);
  let maKH = 0;
  try {
    await transaction.begin();
    const request = new sql.Request(transaction);
    request.input("u", sql.VarChar(50), username);
    request.input("p", sql.VarChar(255), hashPassword(password));
    request.input("e", sql.VarChar(120), email);
    request.input("ho", sql.NVarChar(30), ho);
    request.input("td", sql.NVarChar(50), tenDem || null);
    request.input("ten", sql.NVarChar(30), ten);
    request.input("phone", sql.VarChar(15), phone);

    const created = await request.query(`
      DECLARE @id INT = (SELECT ISNULL(MAX(MaTK), 0) + 1 FROM dbo.TaiKhoan WITH (UPDLOCK, HOLDLOCK));
      INSERT INTO dbo.TaiKhoan (MaTK, TenDangNhap, MatKhau, Email, TrangThai, Ho, TenDem, Ten)
      VALUES (@id, @u, @p, @e, 'ONLINE', @ho, @td, @ten);
      INSERT INTO dbo.SoDienThoai (MaTK, SDT) VALUES (@id, @phone);
      INSERT INTO dbo.KhachHang (MaKH, MaHang) VALUES (@id, 1);
      INSERT INTO dbo.GioHang (MaGio, MaKH) VALUES (@id, @id);
      SELECT @id AS MaTK;`);
    maKH = Number(created.recordset[0].MaTK);
    await transaction.commit();
  } catch {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    fail("Không thể tạo tài khoản. Vui lòng thử lại.");
  }

  await startSession(maKH);
  try {
    await mergeGuestCart(maKH);
  } catch {
    // ignore
  }
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function logoutAction(): Promise<void> {
  const user = await getSessionUser();
  if (user) {
    const pool = await getPool();
    await pool
      .request()
      .input("id", sql.Int, user.MaTK)
      .query("UPDATE dbo.TaiKhoan SET TrangThai = 'OFFLINE' WHERE MaTK = @id");
  }
  await endSession();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await requireCustomer();
  const ho = String(formData.get("ho") || "").trim();
  const tenDem = String(formData.get("tenDem") || "").trim();
  const ten = String(formData.get("ten") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const ngaySinh = String(formData.get("ngaySinh") || "").trim();
  const gioiTinh = String(formData.get("gioiTinh") || "").trim();

  if (!ho || !ten) redirect(`/account?error=${encodeURIComponent("Họ tên không được để trống.")}`);

  const pool = await getPool();
  try {
    await pool
      .request()
      .input("id", sql.Int, user.MaTK)
      .input("ho", sql.NVarChar(30), ho)
      .input("td", sql.NVarChar(50), tenDem || null)
      .input("ten", sql.NVarChar(30), ten)
      .input("e", sql.VarChar(120), email)
      .input("ns", sql.Date, ngaySinh || null)
      .input("gt", sql.NVarChar(10), gioiTinh || null)
      .query(`
        UPDATE dbo.TaiKhoan SET Ho = @ho, TenDem = @td, Ten = @ten, Email = @e WHERE MaTK = @id;
        UPDATE dbo.KhachHang SET NgaySinh = @ns, GioiTinh = @gt WHERE MaKH = @id;`);

    if (phone) {
      await pool
        .request()
        .input("id", sql.Int, user.MaTK)
        .input("phone", sql.VarChar(15), phone)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM dbo.SoDienThoai WHERE MaTK = @id AND SDT = @phone)
          BEGIN
            DELETE FROM dbo.SoDienThoai WHERE MaTK = @id;
            INSERT INTO dbo.SoDienThoai (MaTK, SDT) VALUES (@id, @phone);
          END`);
    }
  } catch {
    redirect(`/account?error=${encodeURIComponent("Email hoặc số điện thoại đã được sử dụng.")}`);
  }
  revalidatePath("/account");
  redirect("/account?ok=1");
}

export async function addAddressAction(formData: FormData): Promise<void> {
  const user = await requireCustomer();
  const name = String(formData.get("tenNguoiNhan") || "").trim();
  const phone = String(formData.get("sdt") || "").trim();
  const address = String(formData.get("diaChi") || "").trim();
  const macDinh = formData.get("macDinh") === "on";

  if (!name || !phone || !address) {
    redirect(`/account/addresses?error=${encodeURIComponent("Vui lòng nhập đủ thông tin địa chỉ.")}`);
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin();
    const request = new sql.Request(transaction);
    request.input("kh", sql.Int, user.MaKH);
    request.input("name", sql.NVarChar(80), name);
    request.input("phone", sql.VarChar(15), phone);
    request.input("addr", sql.NVarChar(255), address);
    request.input("macDinh", sql.Bit, macDinh);
    await request.query(`
      IF @macDinh = 1 UPDATE dbo.DiaChiGiaoHang SET MacDinh = 0 WHERE MaKH = @kh;
      DECLARE @id INT = (SELECT ISNULL(MAX(MaDiaChi), 0) + 1 FROM dbo.DiaChiGiaoHang WITH (UPDLOCK, HOLDLOCK) WHERE MaKH = @kh);
      INSERT INTO dbo.DiaChiGiaoHang (MaKH, MaDiaChi, TenNguoiNhan, SDT, MacDinh, DiaChiChiTiet)
      VALUES (@kh, @id, @name, @phone, @macDinh, @addr);`);
    await transaction.commit();
  } catch {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    redirect(`/account/addresses?error=${encodeURIComponent("Không thể lưu địa chỉ.")}`);
  }
  revalidatePath("/account/addresses");
  redirect("/account/addresses?ok=1");
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const user = await requireCustomer();
  const maDiaChi = Number(formData.get("maDiaChi"));
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin();
    const request = new sql.Request(transaction);
    request.input("kh", sql.Int, user.MaKH);
    request.input("id", sql.Int, maDiaChi);
    await request.query(`
      UPDATE dbo.DiaChiGiaoHang SET MacDinh = 0 WHERE MaKH = @kh;
      UPDATE dbo.DiaChiGiaoHang SET MacDinh = 1 WHERE MaKH = @kh AND MaDiaChi = @id;`);
    await transaction.commit();
  } catch {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
  }
  revalidatePath("/account/addresses");
  redirect("/account/addresses");
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const user = await requireCustomer();
  const maDiaChi = Number(formData.get("maDiaChi"));
  const pool = await getPool();
  await pool
    .request()
    .input("kh", sql.Int, user.MaKH)
    .input("id", sql.Int, maDiaChi)
    .query("DELETE FROM dbo.DiaChiGiaoHang WHERE MaKH = @kh AND MaDiaChi = @id");
  revalidatePath("/account/addresses");
  redirect("/account/addresses");
}
