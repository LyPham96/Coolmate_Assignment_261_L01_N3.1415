"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { getPool, sql } from "@/lib/db";
import { clearCart, getCartLines } from "@/lib/cart";
import { SHIPPING_FEE } from "@/lib/constants";

function digits(value: unknown): string {
  return String(value || "").replace(/\D/g, "");
}

function failCheckout(message: string): never {
  redirect(`/checkout?error=${encodeURIComponent(message)}`);
}

export async function placeOrderAction(formData: FormData): Promise<void> {
  const name = String(formData.get("tenNguoiNhan") || "").trim();
  const phone = String(formData.get("sdt") || "").trim();
  const address = String(formData.get("diaChi") || "").trim();
  const payment = String(formData.get("phuongThuc") || "COD");
  const code = String(formData.get("maGiamGia") || "").trim().toUpperCase();

  if (!name || !phone || !address) failCheckout("Vui lòng nhập đầy đủ thông tin nhận hàng.");
  if (!/^0\d{9,10}$/.test(phone)) failCheckout("Số điện thoại không hợp lệ.");
  if (!["COD", "CHUYEN_KHOAN"].includes(payment)) failCheckout("Phương thức thanh toán không hợp lệ.");

  const lines = await getCartLines();
  if (lines.length === 0) failCheckout("Giỏ hàng đang trống.");

  const user = await getSessionUser();
  const maKH = user?.MaKH ?? null;
  const pool = await getPool();

  let discount: {
    MaGG: number;
    Ten: string;
    Loai: string;
    GiaTri: number;
    DonToiThieu: number;
    GiamToiDa: number;
    ChiThanhVien: boolean;
  } | null = null;

  if (code) {
    const result = await pool
      .request()
      .input("code", sql.NVarChar(80), code)
      .query(`
        SELECT MaGG, Ten, Loai, GiaTri, DonToiThieu, GiamToiDa, ChiThanhVien
        FROM dbo.MaGiamGia
        WHERE Ten = @code AND BatDau <= SYSDATETIME() AND KetThuc >= SYSDATETIME()
          AND SoLuotDaDung < LuotToiDa`);
    discount = result.recordset[0] || null;
    if (!discount) failCheckout("Mã giảm giá không tồn tại, hết hạn hoặc đã hết lượt.");

    if (discount.ChiThanhVien) {
      if (!maKH) failCheckout("Mã này chỉ dành cho thành viên đã lưu mã.");
      const saved = await pool
        .request()
        .input("kh", sql.Int, maKH)
        .input("gg", sql.Int, discount.MaGG)
        .query("SELECT 1 AS ok FROM dbo.LuuMa WHERE MaKH = @kh AND MaGG = @gg");
      if (saved.recordset.length === 0) failCheckout("Bạn cần lưu mã này vào ví ưu đãi trước.");
      const used = await pool
        .request()
        .input("kh", sql.Int, maKH)
        .input("gg", sql.Int, discount.MaGG)
        .query("SELECT 1 AS ok FROM dbo.DonHang WHERE MaKH = @kh AND MaGG = @gg AND TrangThai <> N'DA_HUY'");
      if (used.recordset.length > 0) failCheckout("Bạn đã sử dụng mã thành viên này rồi.");
    }
  }

  const goodsPreview = lines.reduce((sum, l) => sum + Number(l.GiaBan) * l.SoLuong, 0);
  if (discount && goodsPreview < Number(discount.DonToiThieu)) {
    failCheckout(`Đơn hàng tối thiểu ${Number(discount.DonToiThieu).toLocaleString("vi-VN")}đ để dùng mã này.`);
  }

  let goods = 0;
  let discountAmount = 0;
  const transaction = new sql.Transaction(pool);
  let maDon = 0;

  try {
    await transaction.begin();

    const orderLines: { MaSP: number; STTPB: number; SoLuong: number; DonGiaMua: number }[] = [];

    for (const line of lines) {
      const lock = new sql.Request(transaction);
      lock.input("sp", sql.Int, line.MaSP);
      lock.input("stt", sql.Int, line.STTPB);
      const result = await lock.query(`
        SELECT pb.MaSP, pb.STT, pb.GiaBan, pb.TrangThai AS TrangThaiPB,
               sp.TrangThai AS TrangThaiSP, sp.TenSP,
               ISNULL(tk.SoLuongHienCo, 0) AS SoLuongHienCo,
               ISNULL(tk.SoLuongDangGiu, 0) AS SoLuongDangGiu
        FROM dbo.PhienBanSanPham AS pb WITH (UPDLOCK, HOLDLOCK)
        JOIN dbo.SanPham AS sp ON sp.MaSP = pb.MaSP
        LEFT JOIN dbo.TonKho AS tk WITH (UPDLOCK, HOLDLOCK)
          ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
        WHERE pb.MaSP = @sp AND pb.STT = @stt`);
      const row = result.recordset[0];
      if (!row || row.TrangThaiPB !== "DANG_BAN" || row.TrangThaiSP !== "DANG_BAN") {
        throw new Error(`${line.TenSP} không còn bán.`);
      }
      const available = Number(row.SoLuongHienCo) - Number(row.SoLuongDangGiu);
      if (available < line.SoLuong) {
        throw new Error(`${line.TenSP} chỉ còn ${available} sản phẩm.`);
      }
      goods += Number(row.GiaBan) * line.SoLuong;
      orderLines.push({
        MaSP: line.MaSP,
        STTPB: line.STTPB,
        SoLuong: line.SoLuong,
        DonGiaMua: Number(row.GiaBan),
      });
    }

    if (discount) {
      if (goods < Number(discount.DonToiThieu)) {
        throw new Error("Đơn hàng chưa đạt mức tối thiểu của mã giảm giá.");
      }
      discountAmount =
        discount.Loai === "PHAN_TRAM"
          ? Math.floor((goods * Number(discount.GiaTri)) / 100)
          : Number(discount.GiaTri);
      discountAmount = Math.min(discountAmount, Number(discount.GiamToiDa), goods);
    }

    const total = goods + SHIPPING_FEE - discountAmount;
    if (total < 0) throw new Error("Số tiền thanh toán không hợp lệ.");

    const idRequest = new sql.Request(transaction);
    idRequest.input("kh", sql.Int, maKH);
    idRequest.input("ship", sql.Decimal(18, 0), SHIPPING_FEE);
    idRequest.input("discount", sql.Decimal(18, 0), discountAmount);
    idRequest.input("name", sql.NVarChar(80), name);
    idRequest.input("phone", sql.VarChar(15), phone);
    idRequest.input("address", sql.NVarChar(255), address);
    idRequest.input("gg", sql.Int, discount?.MaGG ?? null);
    const created = await idRequest.query(`
      DECLARE @id INT = (SELECT ISNULL(MAX(MaDon), 0) + 1 FROM dbo.DonHang WITH (UPDLOCK, HOLDLOCK));
      INSERT INTO dbo.DonHang (MaDon, PhiVanChuyen, GiaTriGiamGia, TenNguoiNhan, SDTNguoiNhan, DiaChiGiao, TrangThai, MaKH, MaGG)
      VALUES (@id, @ship, @discount, @name, @phone, @address, N'CHO_XAC_NHAN', @kh, @gg);
      SELECT @id AS MaDon;`);
    maDon = Number(created.recordset[0]?.MaDon || 0);
    if (!maDon) throw new Error("Không thể tạo đơn hàng.");

    for (let i = 0; i < orderLines.length; i += 1) {
      const line = orderLines[i];
      const insertLine = new sql.Request(transaction);
      insertLine.input("maDon", sql.Int, maDon);
      insertLine.input("stt", sql.Int, i + 1);
      insertLine.input("sp", sql.Int, line.MaSP);
      insertLine.input("sttp", sql.Int, line.STTPB);
      insertLine.input("qty", sql.Int, line.SoLuong);
      insertLine.input("price", sql.Decimal(18, 0), line.DonGiaMua);
      await insertLine.query(`
        INSERT INTO dbo.ChiTietDonHang (MaDon, STT, MaSP, STTPB, SoLuong, DonGiaMua)
        VALUES (@maDon, @stt, @sp, @sttp, @qty, @price)`);

      const hold = new sql.Request(transaction);
      hold.input("sp", sql.Int, line.MaSP);
      hold.input("sttp", sql.Int, line.STTPB);
      hold.input("qty", sql.Int, line.SoLuong);
      await hold.query(`
        UPDATE dbo.TonKho
        SET SoLuongDangGiu = SoLuongDangGiu + @qty, ThoiDiemCapNhat = SYSDATETIME()
        WHERE MaSP = @sp AND STTPB = @sttp`);
    }

    const paymentRequest = new sql.Request(transaction);
    paymentRequest.input("maDon", sql.Int, maDon);
    paymentRequest.input("method", sql.NVarChar(20), payment);
    paymentRequest.input("total", sql.Decimal(18, 0), total);
    await paymentRequest.query(`
      DECLARE @ttId INT = (SELECT ISNULL(MAX(MaTT), 0) + 1 FROM dbo.ThanhToan WITH (UPDLOCK, HOLDLOCK));
      INSERT INTO dbo.ThanhToan (MaTT, MaDon, PhuongThuc, SoTien, TrangThai, MaThamChieu, XacNhanLuc)
      VALUES (@ttId, @maDon, @method, @total,
              CASE WHEN @method = N'COD' THEN N'CHO_XU_LY' ELSE N'THANH_CONG' END,
              CASE WHEN @method = N'COD' THEN NULL ELSE CONCAT(N'BANK-', @maDon) END,
              CASE WHEN @method = N'COD' THEN NULL ELSE SYSDATETIME() END)`);

    if (discount) {
      const usage = new sql.Request(transaction);
      usage.input("gg", sql.Int, discount.MaGG);
      await usage.query(`
        UPDATE dbo.MaGiamGia SET SoLuotDaDung = SoLuotDaDung + 1
        WHERE MaGG = @gg AND SoLuotDaDung < LuotToiDa`);
    }

    if (maKH) {
      const clear = new sql.Request(transaction);
      clear.input("kh", sql.Int, maKH);
      await clear.query(`
        DELETE ct FROM dbo.ChiTietGioHang AS ct
        JOIN dbo.GioHang AS gh ON gh.MaGio = ct.MaGio
        WHERE gh.MaKH = @kh`);
    }

    await transaction.commit();
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    const message = err instanceof Error ? err.message : "Không thể đặt hàng. Vui lòng thử lại.";
    failCheckout(message);
  }

  await clearCart();
  revalidatePath("/", "layout");
  revalidatePath("/cart");
  redirect(`/orders/${maDon}?sdt=${encodeURIComponent(phone)}&new=1`);
}

function accessMatches(
  order: { MaKH: number | null; SDTNguoiNhan: string },
  user: { MaKH: number | null } | null,
  sdt: string
): boolean {
  if (user?.MaKH && order.MaKH === user.MaKH) return true;
  return sdt !== "" && digits(order.SDTNguoiNhan) === digits(sdt);
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const maDon = Number(formData.get("maDon"));
  const sdt = String(formData.get("sdt") || "");
  const back = `/orders/${maDon}${sdt ? `?sdt=${encodeURIComponent(sdt)}` : ""}`;
  if (!Number.isInteger(maDon)) redirect("/account/orders");

  const user = await getSessionUser();
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  let error = "";
  try {
    await transaction.begin();
    const lock = new sql.Request(transaction);
    lock.input("id", sql.Int, maDon);
    const result = await lock.query(`
      SELECT dh.MaDon, dh.MaKH, dh.SDTNguoiNhan, dh.TrangThai,
             (SELECT COUNT(*) FROM dbo.ThanhToan WHERE MaDon = dh.MaDon AND TrangThai = N'THANH_CONG') AS DaThanhToan
      FROM dbo.DonHang AS dh WITH (UPDLOCK, HOLDLOCK) WHERE dh.MaDon = @id`);
    const order = result.recordset[0];
    if (!order || !accessMatches(order, user, sdt)) throw new Error("Không tìm thấy đơn hàng.");
    if (!["CHO_XAC_NHAN", "DANG_CHUAN_BI"].includes(order.TrangThai)) {
      throw new Error("Chỉ có thể hủy đơn đang chờ xác nhận hoặc đang chuẩn bị.");
    }

    const linesResult = await new sql.Request(transaction)
      .input("id", sql.Int, maDon)
      .query("SELECT STT, MaSP, STTPB, SoLuong, DonGiaMua FROM dbo.ChiTietDonHang WHERE MaDon = @id");
    const lines = linesResult.recordset;

    await new sql.Request(transaction)
      .input("id", sql.Int, maDon)
      .query("UPDATE dbo.DonHang SET TrangThai = N'DA_HUY' WHERE MaDon = @id");

    for (const line of lines) {
      const release = new sql.Request(transaction);
      release.input("sp", sql.Int, line.MaSP);
      release.input("sttp", sql.Int, line.STTPB);
      release.input("qty", sql.Int, line.SoLuong);
      await release.query(`
        UPDATE dbo.TonKho
        SET SoLuongDangGiu = CASE WHEN SoLuongDangGiu >= @qty THEN SoLuongDangGiu - @qty ELSE 0 END,
            ThoiDiemCapNhat = SYSDATETIME()
        WHERE MaSP = @sp AND STTPB = @sttp`);
    }

    if (Number(order.DaThanhToan) > 0) {
      for (const line of lines) {
        const refund = new sql.Request(transaction);
        refund.input("id", sql.Int, maDon);
        refund.input("stt", sql.Int, line.STT);
        refund.input("qty", sql.Int, line.SoLuong);
        refund.input("amount", sql.Decimal(18, 0), Number(line.SoLuong) * Number(line.DonGiaMua));
        await refund.query(`
          DECLARE @ycId INT = (SELECT ISNULL(MAX(MaYC), 0) + 1 FROM dbo.YeuCauDoiTra WITH (UPDLOCK, HOLDLOCK));
          INSERT INTO dbo.YeuCauDoiTra (MaYC, MaDon, STT, LoaiYeuCau, LyDo, SoLuong, SoTien, TrangThaiXuLy)
          VALUES (@ycId, @id, @stt, N'HOAN_TIEN', N'Đơn hàng đã hủy sau khi thanh toán', @qty, @amount, N'CHO_XU_LY')`);
      }
    }

    await transaction.commit();
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    error = err instanceof Error ? err.message : "Không thể hủy đơn hàng.";
  }

  if (error) redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(error)}`);
  revalidatePath(`/orders/${maDon}`, "page");
  revalidatePath("/account/orders");
  redirect(`${back}${back.includes("?") ? "&" : "?"}ok=cancelled`);
}

export async function submitReviewAction(formData: FormData): Promise<void> {
  const maDon = Number(formData.get("maDon"));
  const stt = Number(formData.get("stt"));
  const sdt = String(formData.get("sdt") || "");
  const soSao = Number(formData.get("soSao"));
  const noiDung = String(formData.get("noiDung") || "").trim();
  const back = `/orders/${maDon}${sdt ? `?sdt=${encodeURIComponent(sdt)}` : ""}`;

  if (!Number.isInteger(maDon) || !Number.isInteger(stt) || soSao < 1 || soSao > 5) {
    redirect(back);
  }

  const user = await getSessionUser();
  const pool = await getPool();
  const orderResult = await pool
    .request()
    .input("id", sql.Int, maDon)
    .query("SELECT MaDon, MaKH, SDTNguoiNhan, TrangThai FROM dbo.DonHang WHERE MaDon = @id");
  const order = orderResult.recordset[0];
  if (!order || !accessMatches(order, user, sdt) || order.TrangThai !== "HOAN_THANH") {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Chỉ được đánh giá đơn đã hoàn thành.")}`);
  }

  const nameResult = await pool
    .request()
    .input("id", sql.Int, maDon)
    .query(`
      SELECT CASE WHEN kh.MaKH IS NULL THEN dh.TenNguoiNhan
                  ELSE CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) END AS TenHienThi
      FROM dbo.DonHang dh
      LEFT JOIN dbo.KhachHang kh ON kh.MaKH = dh.MaKH
      LEFT JOIN dbo.TaiKhoan tk ON tk.MaTK = dh.MaKH
      WHERE dh.MaDon = @id`);
  const tenHienThi = nameResult.recordset[0]?.TenHienThi || "Khách hàng";

  try {
    await pool
      .request()
      .input("id", sql.Int, maDon)
      .input("stt", sql.Int, stt)
      .input("name", sql.NVarChar(80), tenHienThi)
      .input("sao", sql.TinyInt, soSao)
      .input("noidung", sql.NVarChar(500), noiDung || null)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM dbo.DanhGia WHERE MaDon = @id AND STT = @stt)
        BEGIN
          DECLARE @dgId INT = (SELECT ISNULL(MAX(MaDG), 0) + 1 FROM dbo.DanhGia WITH (UPDLOCK, HOLDLOCK));
          INSERT INTO dbo.DanhGia (MaDG, MaDon, STT, TenHienThi, SoSao, NoiDung)
          VALUES (@dgId, @id, @stt, @name, @sao, @noidung);
        END`);
  } catch {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Không thể gửi đánh giá.")}`);
  }

  revalidatePath(`/orders/${maDon}`, "page");
  redirect(`${back}${back.includes("?") ? "&" : "?"}ok=reviewed`);
}

export async function submitReturnAction(formData: FormData): Promise<void> {
  const maDon = Number(formData.get("maDon"));
  const stt = Number(formData.get("stt"));
  const sdt = String(formData.get("sdt") || "");
  const loai = String(formData.get("loai") || "DOI_SIZE");
  const soLuong = Number(formData.get("soLuong") || 1);
  const lyDo = String(formData.get("lyDo") || "").trim();
  const back = `/orders/${maDon}${sdt ? `?sdt=${encodeURIComponent(sdt)}` : ""}`;

  if (!Number.isInteger(maDon) || !Number.isInteger(stt) || soLuong < 1) redirect(back);
  if (!["DOI_SIZE", "DOI_MAU", "DOI_SAN_PHAM", "HOAN_TIEN"].includes(loai)) redirect(back);

  const user = await getSessionUser();
  const pool = await getPool();
  const result = await pool
    .request()
    .input("id", sql.Int, maDon)
    .input("stt", sql.Int, stt)
    .query(`
      SELECT dh.MaDon, dh.MaKH, dh.SDTNguoiNhan, dh.TrangThai, dh.HoanThanhLuc,
             ct.SoLuong, ct.DonGiaMua,
             ISNULL((SELECT SUM(SoLuong) FROM dbo.YeuCauDoiTra WHERE MaDon = @id AND STT = @stt), 0) AS DaYeuCau
      FROM dbo.DonHang dh
      JOIN dbo.ChiTietDonHang ct ON ct.MaDon = dh.MaDon AND ct.STT = @stt
      WHERE dh.MaDon = @id`);
  const order = result.recordset[0];
  if (!order || !accessMatches(order, user, sdt)) redirect(back);
  if (order.TrangThai !== "HOAN_THANH") {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Chỉ đổi trả đơn đã hoàn thành.")}`);
  }

  const days = order.HoanThanhLuc
    ? Math.floor((Date.now() - new Date(order.HoanThanhLuc).getTime()) / 86400000)
    : 999;
  if (days > 60) {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Đã quá 60 ngày kể từ khi đơn hoàn thành.")}`);
  }
  if (Number(order.DaYeuCau) + soLuong > Number(order.SoLuong)) {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Số lượng đổi trả vượt quá số lượng đã mua.")}`);
  }

  const amount = loai === "HOAN_TIEN" ? Number(order.DonGiaMua) * soLuong : 0;

  try {
    await pool
      .request()
      .input("id", sql.Int, maDon)
      .input("stt", sql.Int, stt)
      .input("loai", sql.NVarChar(20), loai)
      .input("lydo", sql.NVarChar(255), lyDo || null)
      .input("qty", sql.Int, soLuong)
      .input("amount", sql.Decimal(18, 0), amount)
      .query(`
        DECLARE @ycId INT = (SELECT ISNULL(MAX(MaYC), 0) + 1 FROM dbo.YeuCauDoiTra WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.YeuCauDoiTra (MaYC, MaDon, STT, LoaiYeuCau, LyDo, SoLuong, SoTien, TrangThaiXuLy)
        VALUES (@ycId, @id, @stt, @loai, @lydo, @qty, @amount, N'CHO_XU_LY')`);
  } catch {
    redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent("Không thể tạo yêu cầu đổi trả.")}`);
  }

  revalidatePath(`/orders/${maDon}`, "page");
  redirect(`${back}${back.includes("?") ? "&" : "?"}ok=returned`);
}
