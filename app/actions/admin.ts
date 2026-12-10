"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { can, requireStaff } from "@/lib/auth";
import { getPool, sql } from "@/lib/db";
import { PERMISSIONS } from "@/lib/constants";

function guard(permission: string) {
  return requireStaff().then((user) => {
    if (!can(user, permission)) redirect("/admin?denied=1");
    return user;
  });
}

function num(value: FormDataEntryValue | null, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

// ---------------- SAN PHAM ----------------

export async function createProductAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.PRODUCT);
  const maSP = num(formData.get("maSP"));
  const maDM = num(formData.get("maDM"));
  const tenSP = String(formData.get("tenSP") || "").trim();
  const moTa = String(formData.get("moTa") || "").trim();
  const chatLieu = String(formData.get("chatLieu") || "").trim();
  const gia = num(formData.get("giaNiemYet"));
  const sku = String(formData.get("sku") || "").trim();
  const kichCo = String(formData.get("kichCo") || "").trim();
  const mauSac = String(formData.get("mauSac") || "").trim();
  const giaBan = num(formData.get("giaBan"));
  const soLuong = num(formData.get("soLuong"));
  const hinhAnh = String(formData.get("hinhAnh") || "").trim();

  const fail = (message: string) =>
    redirect(`/admin/products/new?error=${encodeURIComponent(message)}`);

  if (!Number.isInteger(maSP) || maSP <= 0) fail("Mã sản phẩm phải là số nguyên dương.");
  if (!Number.isInteger(maDM) || maDM <= 0) fail("Vui lòng chọn danh mục.");
  if (!tenSP || !moTa || !chatLieu) fail("Vui lòng nhập tên, mô tả và chất liệu.");
  if (gia <= 0) fail("Giá niêm yết phải lớn hơn 0.");

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin();
    const req = new sql.Request(transaction);
    req.input("MaSP", sql.Int, maSP);
    req.input("MaDM", sql.Int, maDM);
    req.input("TenSP", sql.NVarChar(sql.MAX), tenSP);
    req.input("MoTa", sql.NVarChar(sql.MAX), moTa);
    req.input("ChatLieu", sql.NVarChar(sql.MAX), chatLieu);
    req.input("GiaNiemYet", sql.Decimal(38, 10), gia);
    await req.execute("dbo.usp_ThemSanPham");

    if (sku) {
      if (!kichCo || !mauSac || giaBan <= 0 || giaBan > gia) {
        throw new Error("Phiên bản cần đủ size, màu và giá bán không vượt giá niêm yết.");
      }
      const variant = new sql.Request(transaction);
      variant.input("sp", sql.Int, maSP);
      variant.input("sku", sql.NVarChar(50), sku);
      variant.input("size", sql.NVarChar(10), kichCo);
      variant.input("color", sql.NVarChar(40), mauSac);
      variant.input("price", sql.Decimal(18, 0), giaBan);
      const inserted = await variant.query(`
        DECLARE @stt INT = (SELECT ISNULL(MAX(STT), 0) + 1 FROM dbo.PhienBanSanPham WHERE MaSP = @sp);
        INSERT INTO dbo.PhienBanSanPham (MaSP, STT, SKU, KichCo, MauSac, GiaBan, TrangThai)
        VALUES (@sp, @stt, @sku, @size, @color, @price, N'DANG_BAN');
        SELECT @stt AS STT;`);

      const stock = new sql.Request(transaction);
      stock.input("sp", sql.Int, maSP);
      stock.input("stt", sql.Int, inserted.recordset[0].STT);
      stock.input("qty", sql.Int, Math.max(0, soLuong));
      await stock.query(`
        DECLARE @ton INT = (SELECT ISNULL(MAX(MaTon), 0) + 1 FROM dbo.TonKho WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.TonKho (MaTon, MaSP, STTPB, SoLuongHienCo, SoLuongDangGiu)
        VALUES (@ton, @sp, @stt, @qty, 0);`);
    }

    if (hinhAnh) {
      const image = new sql.Request(transaction);
      image.input("sp", sql.Int, maSP);
      image.input("url", sql.NVarChar(255), hinhAnh);
      await image.query(`
        DECLARE @h INT = (SELECT ISNULL(MAX(MaHinh), 0) + 1 FROM dbo.HinhAnhSanPham WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.HinhAnhSanPham (MaHinh, MaSP, DuongDan, ThuTu) VALUES (@h, @sp, @url, 1);`);
    }

    await transaction.commit();
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    fail(err instanceof Error ? err.message : "Không thể tạo sản phẩm.");
  }

  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect("/admin/products?ok=created");
}

export async function updateProductAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.PRODUCT);
  const maSP = num(formData.get("maSP"));
  const maDM = num(formData.get("maDM"));
  const tenSP = String(formData.get("tenSP") || "").trim();
  const moTa = String(formData.get("moTa") || "").trim();
  const chatLieu = String(formData.get("chatLieu") || "").trim();
  const gia = num(formData.get("giaNiemYet"));
  const trangThai = String(formData.get("trangThai") || "DANG_BAN");
  const back = `/admin/products/${maSP}`;

  const pool = await getPool();
  try {
    const req = pool.request();
    req.input("MaSP", sql.Int, maSP);
    req.input("MaDM", sql.Int, maDM);
    req.input("TenSP", sql.NVarChar(sql.MAX), tenSP);
    req.input("MoTa", sql.NVarChar(sql.MAX), moTa);
    req.input("ChatLieu", sql.NVarChar(sql.MAX), chatLieu);
    req.input("GiaNiemYet", sql.Decimal(38, 10), gia);
    req.input("TrangThai", sql.NVarChar(sql.MAX), trangThai);
    await req.execute("dbo.usp_CapNhatSanPham");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể cập nhật sản phẩm.";
    redirect(`${back}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath(back);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect(`${back}?ok=updated`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.PRODUCT);
  const maSP = num(formData.get("maSP"));
  const pool = await getPool();
  try {
    await pool.request().input("MaSP", sql.Int, maSP).execute("dbo.usp_XoaSanPham");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể xóa sản phẩm.";
    redirect(`/admin/products?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect("/admin/products?ok=deleted");
}

export async function addVariantAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.PRODUCT);
  const maSP = num(formData.get("maSP"));
  const sku = String(formData.get("sku") || "").trim();
  const size = String(formData.get("kichCo") || "").trim();
  const color = String(formData.get("mauSac") || "").trim();
  const price = num(formData.get("giaBan"));
  const qty = Math.max(0, num(formData.get("soLuong")));
  const back = `/admin/products/${maSP}`;

  if (!sku || !size || !color || price <= 0) {
    redirect(`${back}?error=${encodeURIComponent("Vui lòng nhập đủ SKU, size, màu và giá bán.")}`);
  }

  const pool = await getPool();
  try {
    const product = await pool
      .request()
      .input("id", sql.Int, maSP)
      .query("SELECT GiaNiemYet FROM dbo.SanPham WHERE MaSP = @id");
    if (!product.recordset[0]) throw new Error("Sản phẩm không tồn tại.");
    if (price > Number(product.recordset[0].GiaNiemYet)) {
      throw new Error("Giá bán không được vượt giá niêm yết.");
    }

    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();
      const req = new sql.Request(transaction);
      req.input("sp", sql.Int, maSP);
      req.input("sku", sql.NVarChar(50), sku);
      req.input("size", sql.NVarChar(10), size);
      req.input("color", sql.NVarChar(40), color);
      req.input("price", sql.Decimal(18, 0), price);
      const inserted = await req.query(`
        DECLARE @stt INT = (SELECT ISNULL(MAX(STT), 0) + 1 FROM dbo.PhienBanSanPham WITH (UPDLOCK, HOLDLOCK) WHERE MaSP = @sp);
        INSERT INTO dbo.PhienBanSanPham (MaSP, STT, SKU, KichCo, MauSac, GiaBan, TrangThai)
        VALUES (@sp, @stt, @sku, @size, @color, @price, N'DANG_BAN');
        SELECT @stt AS STT;`);

      const stock = new sql.Request(transaction);
      stock.input("sp", sql.Int, maSP);
      stock.input("stt", sql.Int, inserted.recordset[0].STT);
      stock.input("qty", sql.Int, qty);
      await stock.query(`
        DECLARE @ton INT = (SELECT ISNULL(MAX(MaTon), 0) + 1 FROM dbo.TonKho WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.TonKho (MaTon, MaSP, STTPB, SoLuongHienCo, SoLuongDangGiu)
        VALUES (@ton, @sp, @stt, @qty, 0);`);
      await transaction.commit();
    } catch (err) {
      try {
        await transaction.rollback();
      } catch {
        // ignore
      }
      throw err;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể thêm phiên bản.";
    redirect(`${back}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath(back);
  revalidatePath(`/products/${maSP}`);
  redirect(`${back}?ok=variant`);
}

export async function updateStockAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.PRODUCT);
  const maSP = num(formData.get("maSP"));
  const stt = num(formData.get("stt"));
  const qty = Math.max(0, num(formData.get("soLuongHienCo")));
  const warning = Math.max(0, num(formData.get("nguongCanhBao"), 5));
  const back = `/admin/products/${maSP}`;

  const pool = await getPool();
  try {
    const result = await pool
      .request()
      .input("sp", sql.Int, maSP)
      .input("stt", sql.Int, stt)
      .input("qty", sql.Int, qty)
      .input("warn", sql.Int, warning)
      .query(`
        UPDATE dbo.TonKho
        SET SoLuongHienCo = CASE WHEN @qty < SoLuongDangGiu THEN SoLuongDangGiu ELSE @qty END,
            NguongCanhBao = @warn, ThoiDiemCapNhat = SYSDATETIME()
        WHERE MaSP = @sp AND STTPB = @stt;
        IF @@ROWCOUNT = 0 THROW 53001, N'Không tìm thấy tồn kho của phiên bản.', 1;`);
    void result;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể cập nhật tồn kho.";
    redirect(`${back}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath(back);
  redirect(`${back}?ok=stock`);
}

// ---------------- DANH MUC ----------------

export async function createCategoryAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.CATEGORY);
  const ten = String(formData.get("tenDM") || "").trim();
  const moTa = String(formData.get("moTa") || "").trim();
  const parent = num(formData.get("maDMCha")) || null;
  if (!ten) redirect(`/admin/categories?error=${encodeURIComponent("Tên danh mục không được trống.")}`);

  const pool = await getPool();
  try {
    await pool
      .request()
      .input("ten", sql.NVarChar(80), ten)
      .input("mota", sql.NVarChar(255), moTa || null)
      .input("parent", sql.Int, parent)
      .query(`
        IF @parent IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.DanhMuc WHERE MaDM = @parent)
          THROW 53101, N'Danh mục cha không tồn tại.', 1;
        DECLARE @id INT = (SELECT ISNULL(MAX(MaDM), 0) + 1 FROM dbo.DanhMuc WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.DanhMuc (MaDM, TenDM, MoTa, MaDMCha) VALUES (@id, @ten, @mota, @parent);`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể tạo danh mục.";
    redirect(`/admin/categories?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/products");
  redirect("/admin/categories?ok=1");
}

export async function updateCategoryAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.CATEGORY);
  const id = num(formData.get("maDM"));
  const ten = String(formData.get("tenDM") || "").trim();
  const parent = num(formData.get("maDMCha")) || null;
  if (!ten) redirect(`/admin/categories?error=${encodeURIComponent("Tên danh mục không được trống.")}`);

  const pool = await getPool();
  try {
    await pool
      .request()
      .input("id", sql.Int, id)
      .input("ten", sql.NVarChar(80), ten)
      .input("parent", sql.Int, parent)
      .query(`
        IF @parent = @id THROW 53102, N'Danh mục không thể là cha của chính nó.', 1;
        IF @parent IS NOT NULL AND EXISTS (
          WITH Cay AS (
            SELECT MaDM FROM dbo.DanhMuc WHERE MaDM = @id
            UNION ALL
            SELECT dm.MaDM FROM dbo.DanhMuc dm JOIN Cay c ON dm.MaDMCha = c.MaDM
          ) SELECT 1 FROM Cay WHERE MaDM = @parent
        ) THROW 53103, N'Không thể tạo chu trình trong cây danh mục.', 1;
        UPDATE dbo.DanhMuc SET TenDM = @ten, MaDMCha = @parent WHERE MaDM = @id;`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể cập nhật danh mục.";
    redirect(`/admin/categories?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin/categories");
  revalidatePath("/products");
  redirect("/admin/categories?ok=1");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.CATEGORY);
  const id = num(formData.get("maDM"));
  const pool = await getPool();
  try {
    await pool
      .request()
      .input("id", sql.Int, id)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.SanPham WHERE MaDM = @id)
          THROW 53104, N'Danh mục còn sản phẩm, không thể xóa.', 1;
        IF EXISTS (SELECT 1 FROM dbo.DanhMuc WHERE MaDMCha = @id)
          THROW 53105, N'Danh mục còn danh mục con, không thể xóa.', 1;
        DELETE FROM dbo.DanhMuc WHERE MaDM = @id;`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể xóa danh mục.";
    redirect(`/admin/categories?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin/categories");
  redirect("/admin/categories?ok=1");
}

// ---------------- DON HANG ----------------

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const staff = await guard(PERMISSIONS.ORDER);
  const maDon = num(formData.get("maDon"));
  const next = String(formData.get("trangThai") || "");
  const backPage = String(formData.get("back") || "/admin/orders");
  const back = `${backPage}${backPage.includes("?") ? "&" : "?"}`;

  const allowed: Record<string, string[]> = {
    CHO_XAC_NHAN: ["DANG_CHUAN_BI", "DA_HUY"],
    DANG_CHUAN_BI: ["DANG_GIAO", "DA_HUY"],
    DANG_GIAO: ["HOAN_THANH"],
  };

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  let error = "";
  try {
    await transaction.begin();
    const lock = new sql.Request(transaction);
    lock.input("id", sql.Int, maDon);
    const result = await lock.query(`
      SELECT dh.MaDon, dh.MaKH, dh.TrangThai, dh.SoTienThanhToan,
             (SELECT COUNT(*) FROM dbo.ThanhToan WHERE MaDon = dh.MaDon AND TrangThai = N'THANH_CONG') AS DaThanhToan
      FROM dbo.DonHang AS dh WITH (UPDLOCK, HOLDLOCK) WHERE dh.MaDon = @id`);
    const order = result.recordset[0];
    if (!order) throw new Error("Không tìm thấy đơn hàng.");
    if (!(allowed[order.TrangThai] || []).includes(next)) {
      throw new Error("Chuyển trạng thái không hợp lệ.");
    }

    const lines = await new sql.Request(transaction)
      .input("id", sql.Int, maDon)
      .query("SELECT STT, MaSP, STTPB, SoLuong, DonGiaMua FROM dbo.ChiTietDonHang WHERE MaDon = @id");
    const items = lines.recordset;

    if (next === "HOAN_THANH") {
      await new sql.Request(transaction)
        .input("id", sql.Int, maDon)
        .input("nv", sql.Int, staff.MaNV)
        .query(`
          UPDATE dbo.DonHang
          SET TrangThai = N'HOAN_THANH', HoanThanhLuc = SYSDATETIME(), MaNV = @nv
          WHERE MaDon = @id`);

      for (const line of items) {
        const stock = new sql.Request(transaction);
        stock.input("sp", sql.Int, line.MaSP);
        stock.input("stt", sql.Int, line.STTPB);
        stock.input("qty", sql.Int, line.SoLuong);
        await stock.query(`
          UPDATE dbo.TonKho
          SET SoLuongHienCo = CASE WHEN SoLuongHienCo >= @qty THEN SoLuongHienCo - @qty ELSE 0 END,
              SoLuongDangGiu = CASE WHEN SoLuongDangGiu >= @qty THEN SoLuongDangGiu - @qty ELSE 0 END,
              ThoiDiemCapNhat = SYSDATETIME()
          WHERE MaSP = @sp AND STTPB = @stt`);
      }

      await new sql.Request(transaction)
        .input("id", sql.Int, maDon)
        .query(`
          UPDATE dbo.ThanhToan SET TrangThai = N'THANH_CONG', XacNhanLuc = SYSDATETIME()
          WHERE MaDon = @id AND PhuongThuc = N'COD' AND TrangThai = N'CHO_XU_LY'`);

      if (order.MaKH) {
        const points = Math.floor(Number(order.SoTienThanhToan) / 10000);
        if (points > 0) {
          await new sql.Request(transaction)
            .input("kh", sql.Int, order.MaKH)
            .input("points", sql.Int, points)
            .input("id", sql.Int, maDon)
            .query(`
              DECLARE @stt INT = (SELECT ISNULL(MAX(STT), 0) + 1 FROM dbo.BienDongDiem WITH (UPDLOCK, HOLDLOCK) WHERE MaKH = @kh);
              INSERT INTO dbo.BienDongDiem (MaKH, STT, SoLuongDiem, LyDo)
              VALUES (@kh, @stt, @points, CONCAT(N'Hoàn thành đơn hàng #', @id));`);
        }

        const spend = await new sql.Request(transaction)
          .input("kh", sql.Int, order.MaKH)
          .query("SELECT TongChiTieu FROM dbo.v_KhachHang WHERE MaKH = @kh");
        const total = Number(spend.recordset[0]?.TongChiTieu || 0);
        await new sql.Request(transaction)
          .input("kh", sql.Int, order.MaKH)
          .input("total", sql.Decimal(18, 0), total)
          .query(`
            DECLARE @hang INT = (
              SELECT TOP 1 MaHang FROM dbo.HangThanhVien
              WHERE MucChiTieuToiThieu <= @total ORDER BY MucChiTieuToiThieu DESC);
            UPDATE kh SET MaHang = @hang
            FROM dbo.KhachHang AS kh
            JOIN dbo.HangThanhVien AS cu ON cu.MaHang = kh.MaHang
            JOIN dbo.HangThanhVien AS moi ON moi.MaHang = @hang
            WHERE kh.MaKH = @kh AND moi.MucChiTieuToiThieu > cu.MucChiTieuToiThieu;`);
      }
    } else if (next === "DA_HUY") {
      await new sql.Request(transaction)
        .input("id", sql.Int, maDon)
        .input("nv", sql.Int, staff.MaNV)
        .query("UPDATE dbo.DonHang SET TrangThai = N'DA_HUY', MaNV = @nv WHERE MaDon = @id");

      for (const line of items) {
        const release = new sql.Request(transaction);
        release.input("sp", sql.Int, line.MaSP);
        release.input("stt", sql.Int, line.STTPB);
        release.input("qty", sql.Int, line.SoLuong);
        await release.query(`
          UPDATE dbo.TonKho
          SET SoLuongDangGiu = CASE WHEN SoLuongDangGiu >= @qty THEN SoLuongDangGiu - @qty ELSE 0 END,
              ThoiDiemCapNhat = SYSDATETIME()
          WHERE MaSP = @sp AND STTPB = @stt`);
      }

      if (Number(order.DaThanhToan) > 0) {
        for (const line of items) {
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
    } else {
      await new sql.Request(transaction)
        .input("id", sql.Int, maDon)
        .input("status", sql.NVarChar(20), next)
        .input("nv", sql.Int, staff.MaNV)
        .query("UPDATE dbo.DonHang SET TrangThai = @status, MaNV = @nv WHERE MaDon = @id");
    }

    await transaction.commit();
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    error = err instanceof Error ? err.message : "Không thể cập nhật đơn hàng.";
  }

  if (error) redirect(`${back}error=${encodeURIComponent(error)}`);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${maDon}`);
  revalidatePath(`/orders/${maDon}`);
  redirect(`${back}ok=status`);
}

export async function confirmPaymentAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.ORDER);
  const maDon = num(formData.get("maDon"));
  const backPage = String(formData.get("back") || "/admin/orders");
  const pool = await getPool();
  await pool
    .request()
    .input("id", sql.Int, maDon)
    .query(`
      UPDATE dbo.ThanhToan SET TrangThai = N'THANH_CONG', XacNhanLuc = SYSDATETIME()
      WHERE MaDon = @id AND TrangThai = N'CHO_XU_LY'`);
  revalidatePath(backPage);
  revalidatePath(`/orders/${maDon}`);
  redirect(`${backPage}${backPage.includes("?") ? "&" : "?"}ok=paid`);
}

// ---------------- HAU MAI ----------------

export async function updateReviewStatusAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.SUPPORT);
  const maDG = num(formData.get("maDG"));
  const status = String(formData.get("trangThai") || "HIEN_THI");
  const pool = await getPool();
  await pool
    .request()
    .input("id", sql.Int, maDG)
    .input("status", sql.NVarChar(20), status)
    .query("UPDATE dbo.DanhGia SET TrangThai = @status WHERE MaDG = @id");
  revalidatePath("/admin/support");
  revalidatePath("/products");
  redirect("/admin/support?tab=reviews&ok=1");
}

export async function resolveReturnAction(formData: FormData): Promise<void> {
  const staff = await guard(PERMISSIONS.SUPPORT);
  const maYC = num(formData.get("maYC"));
  const status = String(formData.get("trangThai") || "DA_DUYET");
  const note = String(formData.get("ghiChu") || "").trim();
  if (!["DA_DUYET", "TU_CHOI", "HOAN_TAT"].includes(status)) {
    redirect("/admin/support?tab=returns");
  }

  const pool = await getPool();
  await pool
    .request()
    .input("id", sql.Int, maYC)
    .input("status", sql.NVarChar(20), status)
    .input("note", sql.NVarChar(255), note || null)
    .input("nv", sql.Int, staff.MaNV)
    .query(`
      UPDATE dbo.YeuCauDoiTra
      SET TrangThaiXuLy = @status, KetQua = CASE WHEN @status = N'TU_CHOI' THEN N'TU_CHOI' ELSE N'CHAP_NHAN' END,
          GhiChuXuLy = @note, MaNV = @nv
      WHERE MaYC = @id`);
  revalidatePath("/admin/support");
  redirect("/admin/support?tab=returns&ok=1");
}

// ---------------- KHUYEN MAI ----------------

export async function createDiscountAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.MARKETING);
  const ten = String(formData.get("ten") || "").trim().toUpperCase();
  const loai = String(formData.get("loai") || "PHAN_TRAM");
  const giaTri = num(formData.get("giaTri"));
  const donToiThieu = num(formData.get("donToiThieu"));
  const giamToiDa = num(formData.get("giamToiDa"));
  const batDau = String(formData.get("batDau") || "");
  const ketThuc = String(formData.get("ketThuc") || "");
  const luotToiDa = num(formData.get("luotToiDa"));
  const chiThanhVien = formData.get("chiThanhVien") === "on";

  const fail = (message: string) => redirect(`/admin/marketing?tab=discounts&error=${encodeURIComponent(message)}`);
  if (!ten) fail("Mã giảm giá không được trống.");
  if (!["PHAN_TRAM", "SO_TIEN"].includes(loai)) fail("Loại giảm giá không hợp lệ.");
  if (giaTri <= 0 || donToiThieu < 0 || giamToiDa <= 0 || luotToiDa <= 0) fail("Giá trị giảm giá không hợp lệ.");
  if (!batDau || !ketThuc || new Date(ketThuc) <= new Date(batDau)) fail("Thời gian áp dụng không hợp lệ.");

  const pool = await getPool();
  try {
    await pool
      .request()
      .input("ten", sql.NVarChar(80), ten)
      .input("loai", sql.NVarChar(20), loai)
      .input("giatri", sql.Decimal(18, 0), giaTri)
      .input("min", sql.Decimal(18, 0), donToiThieu)
      .input("max", sql.Decimal(18, 0), giamToiDa)
      .input("start", sql.DateTime2, batDau)
      .input("end", sql.DateTime2, ketThuc)
      .input("luot", sql.Int, luotToiDa)
      .input("member", sql.Bit, chiThanhVien)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.MaGiamGia WHERE Ten = @ten)
          THROW 53201, N'Mã giảm giá đã tồn tại.', 1;
        DECLARE @id INT = (SELECT ISNULL(MAX(MaGG), 0) + 1 FROM dbo.MaGiamGia WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.MaGiamGia (MaGG, Ten, Loai, GiaTri, DonToiThieu, GiamToiDa, BatDau, KetThuc, LuotToiDa, ChiThanhVien)
        VALUES (@id, @ten, @loai, @giatri, @min, @max, @start, @end, @luot, @member);`);
  } catch (err) {
    fail(err instanceof Error ? err.message : "Không thể tạo mã giảm giá.");
  }
  revalidatePath("/admin/marketing");
  redirect("/admin/marketing?tab=discounts&ok=1");
}

export async function updateTierAction(formData: FormData): Promise<void> {
  await guard(PERMISSIONS.MARKETING);
  const id = num(formData.get("maHang"));
  const muc = num(formData.get("mucChiTieu"));
  const tyLe = num(formData.get("tyLe"));
  if (muc < 0 || tyLe < 0 || tyLe > 100) {
    redirect(`/admin/marketing?tab=tiers&error=${encodeURIComponent("Giá trị hạng thành viên không hợp lệ.")}`);
  }
  const pool = await getPool();
  await pool
    .request()
    .input("id", sql.Int, id)
    .input("muc", sql.Decimal(18, 0), muc)
    .input("tyle", sql.Decimal(5, 2), tyLe)
    .query("UPDATE dbo.HangThanhVien SET MucChiTieuToiThieu = @muc, TyLeUuDai = @tyle WHERE MaHang = @id");
  revalidatePath("/admin/marketing");
  redirect("/admin/marketing?tab=tiers&ok=1");
}

// ---------------- TAI KHOAN ----------------

export async function toggleAccountAction(formData: FormData): Promise<void> {
  const staff = await guard(PERMISSIONS.ACCOUNT);
  const maTK = num(formData.get("maTK"));
  if (maTK === staff.MaTK) {
    redirect(`/admin/accounts?error=${encodeURIComponent("Không thể tự khóa tài khoản đang đăng nhập.")}`);
  }
  const pool = await getPool();
  const result = await pool
    .request()
    .input("id", sql.Int, maTK)
    .query("SELECT TrangThai FROM dbo.TaiKhoan WHERE MaTK = @id");
  const current = result.recordset[0];
  if (!current) redirect("/admin/accounts?error=" + encodeURIComponent("Tài khoản không tồn tại."));

  const locking = current.TrangThai !== "BI_KHOA";
  const next = locking ? "BI_KHOA" : "OFFLINE";
  const action = locking ? "KHOA" : "MO_KHOA";

  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin();
    await new sql.Request(transaction)
      .input("id", sql.Int, maTK)
      .input("status", sql.VarChar(20), next)
      .query("UPDATE dbo.TaiKhoan SET TrangThai = @status WHERE MaTK = @id");
    await new sql.Request(transaction)
      .input("id", sql.Int, maTK)
      .input("nv", sql.Int, staff.MaNV)
      .input("action", sql.NVarChar(20), action)
      .query(`
        DECLARE @ql INT = (SELECT ISNULL(MAX(MaQL), 0) + 1 FROM dbo.LichSuQuanLy WITH (UPDLOCK, HOLDLOCK));
        INSERT INTO dbo.LichSuQuanLy (MaQL, MaTK, MaNV, HanhDong, LyDo)
        VALUES (@ql, @id, @nv, @action, N'Thao tác từ trang quản trị');`);
    await transaction.commit();
  } catch (err) {
    try {
      await transaction.rollback();
    } catch {
      // ignore
    }
    redirect(`/admin/accounts?error=${encodeURIComponent(err instanceof Error ? err.message : "Không thể cập nhật tài khoản.")}`);
  }
  revalidatePath("/admin/accounts");
  redirect("/admin/accounts?ok=1");
}
