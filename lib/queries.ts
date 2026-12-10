import { getPool, sql, execute, query } from "./db";

export type ProductCard = {
  MaSP: number;
  MaDM: number;
  TenDM: string;
  TenSP: string;
  MoTa: string | null;
  ChatLieu: string | null;
  GiaNiemYet: number;
  NgayTao: string;
  TrangThai: string;
  DiemDanhGiaTB: number;
  SoDanhGia: number;
  SoLuongDaBan: number;
  GiaThapNhat: number;
  GiaCaoNhat: number;
  KhaDung: number;
  HinhAnh: string | null;
  MauSacs: string[];
  KichCos: string[];
};

export type ProductFilters = {
  q?: string;
  category?: number;
  size?: string;
  color?: string;
  material?: string;
  priceFrom?: number;
  priceTo?: number;
  sort?: string;
};

export async function getCategories() {
  return query<{ MaDM: number; TenDM: string; MoTa: string | null; MaDMCha: number | null; SoSanPham: number }>(`
    SELECT dm.MaDM, dm.TenDM, dm.MoTa, dm.MaDMCha,
           (SELECT COUNT(*) FROM dbo.SanPham sp WHERE sp.MaDM = dm.MaDM) AS SoSanPham
    FROM dbo.DanhMuc AS dm
    ORDER BY dm.MaDMCha, dm.MaDM`);
}

export async function getFilterOptions() {
  const pool = await getPool();
  const [materials, colors, sizes] = await Promise.all([
    pool.request().query("SELECT DISTINCT ChatLieu FROM dbo.SanPham WHERE TrangThai = N'DANG_BAN' AND ChatLieu IS NOT NULL ORDER BY ChatLieu"),
    pool.request().query("SELECT DISTINCT MauSac FROM dbo.PhienBanSanPham WHERE TrangThai = N'DANG_BAN' ORDER BY MauSac"),
    pool.request().query("SELECT DISTINCT KichCo FROM dbo.PhienBanSanPham WHERE TrangThai = N'DANG_BAN' ORDER BY KichCo"),
  ]);
  return {
    materials: materials.recordset.map((r: { ChatLieu: string }) => r.ChatLieu),
    colors: colors.recordset.map((r: { MauSac: string }) => r.MauSac),
    sizes: sizes.recordset.map((r: { KichCo: string }) => r.KichCo),
  };
}

export async function getProducts(filters: ProductFilters = {}): Promise<ProductCard[]> {
  const rows = await execute<{
    MaSP: number;
    MaDM: number;
    TenDM: string;
    TenSP: string;
    MoTa: string | null;
    ChatLieu: string | null;
    GiaNiemYet: number;
    NgayTao: string;
    TrangThai: string;
  }>("dbo.usp_LocSanPham", {
    TuKhoa: { type: sql.NVarChar(120), value: filters.q || null },
    MaDM: { type: sql.Int, value: filters.category || null },
    GiaTu: { type: sql.Decimal(18, 0), value: filters.priceFrom ?? null },
    GiaDen: { type: sql.Decimal(18, 0), value: filters.priceTo ?? null },
    TrangThai: { type: sql.NVarChar(20), value: "DANG_BAN" },
    KichCo: { type: sql.NVarChar(20), value: filters.size || null },
    MauSac: { type: sql.NVarChar(60), value: filters.color || null },
    TonKhaDungToiThieu: { type: sql.Int, value: null },
  });

  let filtered = rows;
  if (filters.material) {
    const needle = filters.material.toLowerCase();
    filtered = filtered.filter((r) => (r.ChatLieu || "").toLowerCase().includes(needle));
  }
  if (filtered.length === 0) return [];

  const ids = filtered.map((r) => Number(r.MaSP));
  const idList = ids.join(",");
  const pool = await getPool();

  const variants = await pool.request().query(`
    SELECT pb.MaSP, pb.STT, pb.SKU, pb.KichCo, pb.MauSac, pb.GiaBan,
           ISNULL(tk.SoLuongHienCo - tk.SoLuongDangGiu, 0) AS KhaDung
    FROM dbo.PhienBanSanPham AS pb
    LEFT JOIN dbo.TonKho AS tk ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
    WHERE pb.MaSP IN (${idList}) AND pb.TrangThai = N'DANG_BAN'
    ORDER BY pb.MaSP, pb.STT`);

  const images = await pool.request().query(`
    SELECT MaSP, DuongDan FROM dbo.HinhAnhSanPham
    WHERE MaSP IN (${idList}) ORDER BY MaSP, ThuTu`);

  const meta = await pool.request().query(`
    SELECT MaSP, DiemDanhGiaTB, SoDanhGia, SoLuongDaBan
    FROM dbo.v_SanPham WHERE MaSP IN (${idList})`);

  const metaMap = new Map<number, { DiemDanhGiaTB: number; SoDanhGia: number; SoLuongDaBan: number }>();
  for (const m of meta.recordset) metaMap.set(Number(m.MaSP), m);
  const imageMap = new Map<number, string>();
  for (const img of images.recordset) {
    if (!imageMap.has(Number(img.MaSP))) imageMap.set(Number(img.MaSP), img.DuongDan);
  }
  const variantMap = new Map<number, { colors: Set<string>; sizes: Set<string>; min: number; max: number; stock: number }>();
  for (const v of variants.recordset) {
    const id = Number(v.MaSP);
    const entry = variantMap.get(id) || { colors: new Set<string>(), sizes: new Set<string>(), min: Number(v.GiaBan), max: Number(v.GiaBan), stock: 0 };
    entry.colors.add(v.MauSac);
    entry.sizes.add(v.KichCo);
    entry.min = Math.min(entry.min, Number(v.GiaBan));
    entry.max = Math.max(entry.max, Number(v.GiaBan));
    entry.stock += Number(v.KhaDung);
    variantMap.set(id, entry);
  }

  const cards = filtered.map((r) => {
    const v = variantMap.get(Number(r.MaSP));
    const m = metaMap.get(Number(r.MaSP));
    return {
      ...r,
      DiemDanhGiaTB: Number(m?.DiemDanhGiaTB || 0),
      SoDanhGia: Number(m?.SoDanhGia || 0),
      SoLuongDaBan: Number(m?.SoLuongDaBan || 0),
      GiaThapNhat: v?.min || Number(r.GiaNiemYet),
      GiaCaoNhat: v?.max || Number(r.GiaNiemYet),
      KhaDung: v?.stock || 0,
      HinhAnh: imageMap.get(Number(r.MaSP)) || null,
      MauSacs: v ? [...v.colors] : [],
      KichCos: v ? [...v.sizes] : [],
    } as ProductCard;
  });

  switch (filters.sort) {
    case "price_asc":
      cards.sort((a, b) => a.GiaThapNhat - b.GiaThapNhat);
      break;
    case "price_desc":
      cards.sort((a, b) => b.GiaThapNhat - a.GiaThapNhat);
      break;
    case "bestseller":
      cards.sort((a, b) => b.SoLuongDaBan - a.SoLuongDaBan);
      break;
    case "newest":
      cards.sort((a, b) => String(b.NgayTao).localeCompare(String(a.NgayTao)));
      break;
    default:
      break;
  }
  return cards;
}

export type VariantRow = {
  MaSP: number;
  STT: number;
  SKU: string;
  KichCo: string;
  MauSac: string;
  GiaBan: number;
  TrangThai: string;
  SoLuongHienCo: number;
  SoLuongDangGiu: number;
  KhaDung: number;
};

export type ReviewRow = {
  MaDG: number;
  TenHienThi: string;
  SoSao: number;
  NoiDung: string | null;
  Ngay: string;
};

export async function getProductDetail(maSP: number) {
  const rows = await query<{
    MaSP: number;
    MaDM: number;
    TenDM: string;
    TenSP: string;
    MoTa: string | null;
    ChatLieu: string | null;
    GiaNiemYet: number;
    NgayTao: string;
    TrangThai: string;
    DiemDanhGiaTB: number;
    SoDanhGia: number;
    SoLuongDaBan: number;
  }>(
    `SELECT sp.MaSP, sp.MaDM, dm.TenDM, sp.TenSP, sp.MoTa, sp.ChatLieu,
            sp.GiaNiemYet, sp.NgayTao, sp.TrangThai,
            v.DiemDanhGiaTB, v.SoDanhGia, v.SoLuongDaBan
     FROM dbo.SanPham AS sp
     JOIN dbo.DanhMuc AS dm ON dm.MaDM = sp.MaDM
     JOIN dbo.v_SanPham AS v ON v.MaSP = sp.MaSP
     WHERE sp.MaSP = @id`,
    { id: { type: sql.Int, value: maSP } }
  );
  const product = rows[0];
  if (!product) return null;
  const pool = await getPool();

  const [images, variants, reviews, related] = await Promise.all([
    pool.request().input("id", sql.Int, maSP).query(
      "SELECT MaHinh, DuongDan, ThuTu FROM dbo.HinhAnhSanPham WHERE MaSP = @id ORDER BY ThuTu"
    ),
    pool.request().input("id", sql.Int, maSP).query(`
      SELECT pb.MaSP, pb.STT, pb.SKU, pb.KichCo, pb.MauSac, pb.GiaBan, pb.TrangThai,
             ISNULL(tk.SoLuongHienCo, 0) AS SoLuongHienCo,
             ISNULL(tk.SoLuongDangGiu, 0) AS SoLuongDangGiu,
             ISNULL(tk.SoLuongHienCo - tk.SoLuongDangGiu, 0) AS KhaDung
      FROM dbo.PhienBanSanPham AS pb
      LEFT JOIN dbo.TonKho AS tk ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
      WHERE pb.MaSP = @id ORDER BY pb.STT`),
    pool.request().input("id", sql.Int, maSP).query(`
      SELECT dg.MaDG, dg.TenHienThi, dg.SoSao, dg.NoiDung, dg.Ngay
      FROM dbo.DanhGia AS dg
      JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = dg.MaDon AND ct.STT = dg.STT
      WHERE ct.MaSP = @id AND dg.TrangThai = N'HIEN_THI'
      ORDER BY dg.Ngay DESC`),
    pool.request().input("id", sql.Int, maSP).input("dm", sql.Int, product.MaDM).query(`
      SELECT TOP 4 v.MaSP, v.TenSP, v.GiaNiemYet, v.DiemDanhGiaTB, v.SoDanhGia, v.SoLuongDaBan,
             (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham ha WHERE ha.MaSP = v.MaSP ORDER BY ThuTu) AS HinhAnh
      FROM dbo.v_SanPham AS v
      WHERE v.MaDM = @dm AND v.MaSP <> @id AND v.TrangThai = N'DANG_BAN' ORDER BY v.SoLuongDaBan DESC`),
  ]);

  return {
    product,
    images: images.recordset as { MaHinh: number; DuongDan: string; ThuTu: number }[],
    variants: variants.recordset as VariantRow[],
    reviews: reviews.recordset as ReviewRow[],
    related: related.recordset as {
      MaSP: number;
      TenSP: string;
      GiaNiemYet: number;
      DiemDanhGiaTB: number;
      SoDanhGia: number;
      SoLuongDaBan: number;
      HinhAnh: string | null;
    }[],
  };
}

export type OrderLine = {
  MaDon: number;
  STT: number;
  MaSP: number;
  STTPB: number;
  SoLuong: number;
  DonGiaMua: number;
  TenSP: string;
  SKU: string;
  KichCo: string;
  MauSac: string;
  HinhAnh: string | null;
  DaDanhGia: number;
  DaYeuCau: number;
};

export type OrderDetail = {
  MaDon: number;
  NgayDat: string;
  PhiVanChuyen: number;
  GiaTriGiamGia: number;
  TongGiaTriHang: number;
  SoTienThanhToan: number;
  TenNguoiNhan: string;
  SDTNguoiNhan: string;
  DiaChiGiao: string;
  TrangThai: string;
  HoanThanhLuc: string | null;
  MaKH: number | null;
  MaGG: number | null;
  MaNV: number | null;
  TenKhach: string | null;
  EmailKhach: string | null;
  MaTT: number | null;
  PhuongThuc: string | null;
  SoTienTT: number | null;
  TrangThaiTT: string | null;
  MaThamChieu: string | null;
  XacNhanLuc: string | null;
  lines: OrderLine[];
  returns: {
    MaYC: number;
    MaDon: number;
    STT: number;
    NgayTao: string;
    LoaiYeuCau: string;
    LyDo: string | null;
    SoLuong: number;
    SoTien: number;
    TrangThaiXuLy: string;
    KetQua: string | null;
    GhiChuXuLy: string | null;
    TenNV: string | null;
  }[];
  reviews: {
    MaDG: number;
    MaDon: number;
    STT: number;
    TenHienThi: string;
    SoSao: number;
    NoiDung: string | null;
    Ngay: string;
    TrangThai: string;
  }[];
};

export async function getOrderDetail(maDon: number): Promise<OrderDetail | null> {
  const rows = await query<Omit<OrderDetail, "lines" | "returns" | "reviews">>(`
    SELECT dh.MaDon, dh.NgayDat, dh.PhiVanChuyen, dh.GiaTriGiamGia, dh.TongGiaTriHang,
           dh.SoTienThanhToan, dh.TenNguoiNhan, dh.SDTNguoiNhan, dh.DiaChiGiao,
           dh.TrangThai, dh.HoanThanhLuc, dh.MaKH, dh.MaGG, dh.MaNV,
           CASE WHEN kh.MaKH IS NULL THEN NULL
                ELSE CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) END AS TenKhach,
           tk.Email AS EmailKhach,
           tt.MaTT, tt.PhuongThuc, tt.SoTien AS SoTienTT, tt.TrangThai AS TrangThaiTT,
           tt.MaThamChieu, tt.XacNhanLuc
    FROM dbo.DonHang AS dh
    LEFT JOIN dbo.KhachHang AS kh ON kh.MaKH = dh.MaKH
    LEFT JOIN dbo.TaiKhoan AS tk ON tk.MaTK = dh.MaKH
    OUTER APPLY (
      SELECT TOP 1 * FROM dbo.ThanhToan WHERE MaDon = dh.MaDon ORDER BY MaTT DESC
    ) AS tt
    WHERE dh.MaDon = @id`,
    { id: { type: sql.Int, value: maDon } }
  );
  const order = rows[0];
  if (!order) return null;

  const pool = await getPool();
  const [lines, returns, reviews] = await Promise.all([
    pool.request().input("id", sql.Int, maDon).query(`
      SELECT ct.MaDon, ct.STT, ct.MaSP, ct.STTPB, ct.SoLuong, ct.DonGiaMua,
             sp.TenSP, pb.SKU, pb.KichCo, pb.MauSac,
             (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham WHERE MaSP = ct.MaSP ORDER BY ThuTu) AS HinhAnh,
             (SELECT COUNT(*) FROM dbo.DanhGia dg WHERE dg.MaDon = ct.MaDon AND dg.STT = ct.STT) AS DaDanhGia,
             (SELECT ISNULL(SUM(SoLuong), 0) FROM dbo.YeuCauDoiTra yc WHERE yc.MaDon = ct.MaDon AND yc.STT = ct.STT) AS DaYeuCau
      FROM dbo.ChiTietDonHang AS ct
      JOIN dbo.SanPham AS sp ON sp.MaSP = ct.MaSP
      JOIN dbo.PhienBanSanPham AS pb ON pb.MaSP = ct.MaSP AND pb.STT = ct.STTPB
      WHERE ct.MaDon = @id ORDER BY ct.STT`),
    pool.request().input("id", sql.Int, maDon).query(`
      SELECT yc.MaYC, yc.MaDon, yc.STT, yc.NgayTao, yc.LoaiYeuCau, yc.LyDo, yc.SoLuong,
             yc.SoTien, yc.TrangThaiXuLy, yc.KetQua, yc.GhiChuXuLy,
             CASE WHEN nv.MaNV IS NULL THEN NULL
                  ELSE CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) END AS TenNV
      FROM dbo.YeuCauDoiTra AS yc
      LEFT JOIN dbo.NhanVien AS nv ON nv.MaNV = yc.MaNV
      LEFT JOIN dbo.TaiKhoan AS tk ON tk.MaTK = yc.MaNV
      WHERE yc.MaDon = @id ORDER BY yc.MaYC`),
    pool.request().input("id", sql.Int, maDon).query(`
      SELECT MaDG, MaDon, STT, TenHienThi, SoSao, NoiDung, Ngay, TrangThai
      FROM dbo.DanhGia WHERE MaDon = @id ORDER BY MaDG`),
  ]);

  return {
    ...order,
    lines: lines.recordset as OrderLine[],
    returns: returns.recordset,
    reviews: reviews.recordset,
  };
}

export async function getCustomerOrders(maKH: number) {
  return query<{
    MaDon: number;
    NgayDat: string;
    TrangThai: string;
    SoTienThanhToan: number;
    TongGiaTriHang: number;
    SoMon: number;
    HinhAnh: string | null;
  }>(
    `SELECT dh.MaDon, dh.NgayDat, dh.TrangThai, dh.SoTienThanhToan, dh.TongGiaTriHang,
            (SELECT SUM(ct.SoLuong) FROM dbo.ChiTietDonHang ct WHERE ct.MaDon = dh.MaDon) AS SoMon,
            (SELECT TOP 1 ha.DuongDan FROM dbo.ChiTietDonHang ct
             JOIN dbo.HinhAnhSanPham ha ON ha.MaSP = ct.MaSP
             WHERE ct.MaDon = dh.MaDon ORDER BY ha.ThuTu) AS HinhAnh
     FROM dbo.DonHang AS dh WHERE dh.MaKH = @kh ORDER BY dh.NgayDat DESC`,
    { kh: { type: sql.Int, value: maKH } }
  );
}

export async function getCustomerProfile(maKH: number) {
  const rows = await query<{
    MaTK: number;
    TenDangNhap: string;
    Email: string;
    Ho: string;
    TenDem: string | null;
    Ten: string;
    NgaySinh: string | null;
    GioiTinh: string | null;
    MaHang: number | null;
    TenHang: string | null;
    TyLeUuDai: number | null;
    MucChiTieuToiThieu: number | null;
    TongChiTieu: number;
    SoDiemHienCo: number;
    SDT: string | null;
  }>(
    `SELECT tk.MaTK, tk.TenDangNhap, tk.Email, tk.Ho, tk.TenDem, tk.Ten,
            kh.NgaySinh, kh.GioiTinh, kh.MaHang, htv.TenHang, htv.TyLeUuDai,
            htv.MucChiTieuToiThieu, v.TongChiTieu, v.SoDiemHienCo,
            (SELECT TOP 1 SDT FROM dbo.SoDienThoai WHERE MaTK = tk.MaTK) AS SDT
     FROM dbo.TaiKhoan AS tk
     JOIN dbo.KhachHang AS kh ON kh.MaKH = tk.MaTK
     LEFT JOIN dbo.HangThanhVien AS htv ON htv.MaHang = kh.MaHang
     JOIN dbo.v_KhachHang AS v ON v.MaKH = kh.MaKH
     WHERE tk.MaTK = @kh`,
    { kh: { type: sql.Int, value: maKH } }
  );
  return rows[0] || null;
}

export async function getAddresses(maKH: number) {
  return query<{
    MaKH: number;
    MaDiaChi: number;
    TenNguoiNhan: string;
    SDT: string;
    MacDinh: boolean;
    DiaChiChiTiet: string;
  }>(
    "SELECT MaKH, MaDiaChi, TenNguoiNhan, SDT, MacDinh, DiaChiChiTiet FROM dbo.DiaChiGiaoHang WHERE MaKH = @kh ORDER BY MacDinh DESC, MaDiaChi",
    { kh: { type: sql.Int, value: maKH } }
  );
}

export async function getWallet(maKH: number) {
  return query<{
    MaGG: number;
    Ten: string;
    Loai: string;
    GiaTri: number;
    DonToiThieu: number;
    GiamToiDa: number;
    BatDau: string;
    KetThuc: string;
    LuotToiDa: number;
    SoLuotDaDung: number;
    ChiThanhVien: boolean;
    NgayLuu: string;
  }>(
    `SELECT gg.MaGG, gg.Ten, gg.Loai, gg.GiaTri, gg.DonToiThieu, gg.GiamToiDa,
            gg.BatDau, gg.KetThuc, gg.LuotToiDa, gg.SoLuotDaDung, gg.ChiThanhVien, lm.NgayLuu
     FROM dbo.LuuMa AS lm JOIN dbo.MaGiamGia AS gg ON gg.MaGG = lm.MaGG
     WHERE lm.MaKH = @kh ORDER BY lm.NgayLuu DESC`,
    { kh: { type: sql.Int, value: maKH } }
  );
}

export async function getPublicDiscounts() {
  return query<{
    MaGG: number;
    Ten: string;
    Loai: string;
    GiaTri: number;
    DonToiThieu: number;
    GiamToiDa: number;
    BatDau: string;
    KetThuc: string;
    LuotToiDa: number;
    SoLuotDaDung: number;
    ChiThanhVien: boolean;
  }>(
    `SELECT MaGG, Ten, Loai, GiaTri, DonToiThieu, GiamToiDa, BatDau, KetThuc,
            LuotToiDa, SoLuotDaDung, ChiThanhVien
     FROM dbo.MaGiamGia
     WHERE ChiThanhVien = 0 AND KetThuc >= SYSDATETIME()
     ORDER BY MaGG`
  );
}

export async function getPoints(maKH: number) {
  return query<{ STT: number; SoLuongDiem: number; LyDo: string | null; NgayPhatSinh: string }>(
    "SELECT STT, SoLuongDiem, LyDo, NgayPhatSinh FROM dbo.BienDongDiem WHERE MaKH = @kh ORDER BY NgayPhatSinh DESC",
    { kh: { type: sql.Int, value: maKH } }
  );
}

export async function getTiers() {
  return query<{ MaHang: number; TenHang: string; MucChiTieuToiThieu: number; TyLeUuDai: number }>(
    "SELECT MaHang, TenHang, MucChiTieuToiThieu, TyLeUuDai FROM dbo.HangThanhVien ORDER BY MucChiTieuToiThieu"
  );
}

export async function getWishlist(maKH: number) {
  return query<{
    MaSP: number;
    TenSP: string;
    GiaNiemYet: number;
    NgayLuu: string;
    DiemDanhGiaTB: number;
    SoDanhGia: number;
    HinhAnh: string | null;
  }>(
    `SELECT yt.MaSP, sp.TenSP, sp.GiaNiemYet, yt.NgayLuu,
            v.DiemDanhGiaTB, v.SoDanhGia,
            (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham ha WHERE ha.MaSP = sp.MaSP ORDER BY ThuTu) AS HinhAnh
     FROM dbo.YeuThich AS yt
     JOIN dbo.SanPham AS sp ON sp.MaSP = yt.MaSP
     JOIN dbo.v_SanPham AS v ON v.MaSP = sp.MaSP
     WHERE yt.MaKH = @kh ORDER BY yt.NgayLuu DESC`,
    { kh: { type: sql.Int, value: maKH } }
  );
}

export async function isWished(maKH: number, maSP: number) {
  const rows = await query<{ ok: number }>(
    "SELECT 1 AS ok FROM dbo.YeuThich WHERE MaKH = @kh AND MaSP = @sp",
    { kh: { type: sql.Int, value: maKH }, sp: { type: sql.Int, value: maSP } }
  );
  return rows.length > 0;
}

// ---------------- ADMIN ----------------

export async function getAdminOrders(status?: string) {
  return query<{
    MaDon: number;
    NgayDat: string;
    TenNguoiNhan: string;
    SDTNguoiNhan: string;
    TrangThai: string;
    SoTienThanhToan: number;
    SoMon: number;
    TrangThaiTT: string | null;
    PhuongThuc: string | null;
    MaKH: number | null;
  }>(
    `SELECT dh.MaDon, dh.NgayDat, dh.TenNguoiNhan, dh.SDTNguoiNhan, dh.TrangThai,
            dh.SoTienThanhToan,
            (SELECT SUM(ct.SoLuong) FROM dbo.ChiTietDonHang ct WHERE ct.MaDon = dh.MaDon) AS SoMon,
            tt.TrangThai AS TrangThaiTT, tt.PhuongThuc, dh.MaKH
     FROM dbo.DonHang AS dh
     OUTER APPLY (SELECT TOP 1 TrangThai, PhuongThuc FROM dbo.ThanhToan WHERE MaDon = dh.MaDon ORDER BY MaTT DESC) AS tt
     ${status ? "WHERE dh.TrangThai = @status" : ""}
     ORDER BY dh.NgayDat DESC`,
    status ? { status: { type: sql.NVarChar(20), value: status } } : {}
  );
}

export async function getAdminProducts() {
  return query<{
    MaSP: number;
    TenSP: string;
    TenDM: string;
    GiaNiemYet: number;
    TrangThai: string;
    SoPhienBan: number;
    KhaDung: number;
    SoLuongDaBan: number;
    HinhAnh: string | null;
  }>(
    `SELECT sp.MaSP, sp.TenSP, dm.TenDM, sp.GiaNiemYet, sp.TrangThai,
            (SELECT COUNT(*) FROM dbo.PhienBanSanPham pb WHERE pb.MaSP = sp.MaSP) AS SoPhienBan,
            (SELECT ISNULL(SUM(tk.SoLuongHienCo - tk.SoLuongDangGiu), 0)
             FROM dbo.TonKho tk JOIN dbo.PhienBanSanPham pb ON pb.MaSP = tk.MaSP AND pb.STT = tk.STTPB
             WHERE pb.MaSP = sp.MaSP) AS KhaDung,
            v.SoLuongDaBan,
            (SELECT TOP 1 DuongDan FROM dbo.HinhAnhSanPham ha WHERE ha.MaSP = sp.MaSP ORDER BY ThuTu) AS HinhAnh
     FROM dbo.SanPham AS sp
     JOIN dbo.DanhMuc AS dm ON dm.MaDM = sp.MaDM
     JOIN dbo.v_SanPham AS v ON v.MaSP = sp.MaSP
     ORDER BY sp.MaSP`
  );
}

export async function getAdminCustomers() {
  return query<{
    MaKH: number;
    HoTen: string;
    Email: string;
    SDT: string | null;
    TenHang: string | null;
    NgayTao: string;
    TrangThai: string;
    SoDonHoanThanh: number;
    TongChiTieu: number;
    SoDiemHienCo: number;
  }>(
    `SELECT kh.MaKH,
            CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) AS HoTen,
            tk.Email, (SELECT TOP 1 SDT FROM dbo.SoDienThoai WHERE MaTK = kh.MaKH) AS SDT,
            htv.TenHang, tk.NgayTao, tk.TrangThai,
            (SELECT COUNT(*) FROM dbo.DonHang dh WHERE dh.MaKH = kh.MaKH AND dh.TrangThai = N'HOAN_THANH') AS SoDonHoanThanh,
            v.TongChiTieu, v.SoDiemHienCo
     FROM dbo.KhachHang AS kh
     JOIN dbo.TaiKhoan AS tk ON tk.MaTK = kh.MaKH
     LEFT JOIN dbo.HangThanhVien AS htv ON htv.MaHang = kh.MaHang
     JOIN dbo.v_KhachHang AS v ON v.MaKH = kh.MaKH
     ORDER BY v.TongChiTieu DESC`
  );
}

export async function getAdminAccounts() {
  return query<{
    MaTK: number;
    TenDangNhap: string;
    HoTen: string;
    Email: string;
    TrangThai: string;
    NgayTao: string;
    Loai: string;
    TenVaiTro: string | null;
  }>(
    `SELECT tk.MaTK, tk.TenDangNhap,
            CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) AS HoTen,
            tk.Email, tk.TrangThai, tk.NgayTao,
            CASE WHEN nv.MaNV IS NOT NULL THEN N'Nhân viên' ELSE N'Khách hàng' END AS Loai,
            vt.TenVaiTro
     FROM dbo.TaiKhoan AS tk
     LEFT JOIN dbo.NhanVien AS nv ON nv.MaNV = tk.MaTK
     LEFT JOIN dbo.VaiTro AS vt ON vt.MaVaiTro = nv.MaVaiTro
     ORDER BY tk.MaTK`
  );
}

export async function getAdminReviews() {
  return query<{
    MaDG: number;
    MaDon: number;
    STT: number;
    TenHienThi: string;
    SoSao: number;
    NoiDung: string | null;
    Ngay: string;
    TrangThai: string;
    TenSP: string;
  }>(
    `SELECT dg.MaDG, dg.MaDon, dg.STT, dg.TenHienThi, dg.SoSao, dg.NoiDung, dg.Ngay, dg.TrangThai,
            ct.TenSP
     FROM dbo.DanhGia AS dg
     OUTER APPLY (SELECT TOP 1 sp.TenSP FROM dbo.ChiTietDonHang ct JOIN dbo.SanPham sp ON sp.MaSP = ct.MaSP
                  WHERE ct.MaDon = dg.MaDon AND ct.STT = dg.STT) AS ct
     ORDER BY dg.Ngay DESC`
  );
}

export async function getAdminReturns() {
  return query<{
    MaYC: number;
    MaDon: number;
    STT: number;
    NgayTao: string;
    LoaiYeuCau: string;
    LyDo: string | null;
    SoLuong: number;
    SoTien: number;
    TrangThaiXuLy: string;
    KetQua: string | null;
    GhiChuXuLy: string | null;
    TenSP: string;
    TenNV: string | null;
  }>(
    `SELECT yc.MaYC, yc.MaDon, yc.STT, yc.NgayTao, yc.LoaiYeuCau, yc.LyDo, yc.SoLuong,
            yc.SoTien, yc.TrangThaiXuLy, yc.KetQua, yc.GhiChuXuLy,
            ct.TenSP,
            CASE WHEN nv.MaNV IS NULL THEN NULL ELSE CONCAT_WS(N' ', tk.Ho, NULLIF(tk.TenDem, N''), tk.Ten) END AS TenNV
     FROM dbo.YeuCauDoiTra AS yc
     LEFT JOIN dbo.NhanVien AS nv ON nv.MaNV = yc.MaNV
     LEFT JOIN dbo.TaiKhoan AS tk ON tk.MaTK = yc.MaNV
     OUTER APPLY (SELECT TOP 1 sp.TenSP FROM dbo.ChiTietDonHang ct JOIN dbo.SanPham sp ON sp.MaSP = ct.MaSP
                  WHERE ct.MaDon = yc.MaDon AND ct.STT = yc.STT) AS ct
     ORDER BY yc.NgayTao DESC`
  );
}

export async function getDiscounts() {
  return query<{
    MaGG: number;
    Ten: string;
    Loai: string;
    GiaTri: number;
    DonToiThieu: number;
    GiamToiDa: number;
    BatDau: string;
    KetThuc: string;
    LuotToiDa: number;
    SoLuotDaDung: number;
    ChiThanhVien: boolean;
  }>("SELECT * FROM dbo.MaGiamGia ORDER BY MaGG");
}

export async function getDashboard() {
  const pool = await getPool();
  const [revenue, counts, top, low, recent, customers] = await Promise.all([
    pool.request().query(`
      SELECT dbo.fn_TinhTongDoanhThu(DATEADD(DAY, 1, EOMONTH(SYSDATETIME(), -1)), CAST(SYSDATETIME() AS DATE)) AS DoanhThuThang,
             dbo.fn_TinhTongDoanhThu(CAST(SYSDATETIME() AS DATE), CAST(SYSDATETIME() AS DATE)) AS DoanhThuHomNay`),
    pool.request().query(`
      SELECT TrangThai, COUNT(*) AS SoDon, SUM(SoTienThanhToan) AS TongTien
      FROM dbo.DonHang GROUP BY TrangThai`),
    pool.request().query(`
      SELECT TOP 5 MaSP, TenSP, SoLuongDaBan, DiemDanhGiaTB
      FROM dbo.v_SanPham ORDER BY SoLuongDaBan DESC, MaSP`),
    pool.request().query(`
      SELECT tk.MaSP, tk.STTPB AS STT, sp.TenSP, pb.SKU, tk.SoLuongHienCo, tk.SoLuongDangGiu,
             tk.NguongCanhBao, tk.SoLuongHienCo - tk.SoLuongDangGiu AS KhaDung
      FROM dbo.TonKho AS tk
      JOIN dbo.SanPham AS sp ON sp.MaSP = tk.MaSP
      JOIN dbo.PhienBanSanPham AS pb ON pb.MaSP = tk.MaSP AND pb.STT = tk.STTPB
      WHERE tk.SoLuongHienCo - tk.SoLuongDangGiu <= tk.NguongCanhBao
      ORDER BY KhaDung`),
    pool.request().query(`
      SELECT TOP 8 MaDon, NgayDat, TenNguoiNhan, TrangThai, SoTienThanhToan
      FROM dbo.DonHang ORDER BY NgayDat DESC`),
    execute<{ MaKH: number; HoTen: string; Email: string; TenHang: string; SoLuongDonHang: number; TongChiTieu: number }>(
      "dbo.usp_ThongKeChiTieuKhachHang",
      { TuNgay: { type: sql.DateTime2, value: null }, DenNgay: { type: sql.DateTime2, value: null }, MucChiTieuToiThieu: { type: sql.Decimal(18, 0), value: 0 } }
    ),
  ]);

  return {
    revenue: revenue.recordset[0] as { DoanhThuThang: number | null; DoanhThuHomNay: number | null },
    counts: counts.recordset as { TrangThai: string; SoDon: number; TongTien: number }[],
    top: top.recordset as { MaSP: number; TenSP: string; SoLuongDaBan: number; DiemDanhGiaTB: number }[],
    low: low.recordset as {
      MaSP: number;
      STT: number;
      TenSP: string;
      SKU: string;
      SoLuongHienCo: number;
      SoLuongDangGiu: number;
      NguongCanhBao: number;
      KhaDung: number;
    }[],
    recent: recent.recordset as {
      MaDon: number;
      NgayDat: string;
      TenNguoiNhan: string;
      TrangThai: string;
      SoTienThanhToan: number;
    }[],
    customers: customers.slice(0, 5),
  };
}

export async function getAdminOrderDetail(maDon: number) {
  return getOrderDetail(maDon);
}

export async function getVariantsOfProduct(maSP: number) {
  return query<VariantRow & { TenSP: string }>(
    `SELECT pb.MaSP, pb.STT, pb.SKU, pb.KichCo, pb.MauSac, pb.GiaBan, pb.TrangThai,
            ISNULL(tk.SoLuongHienCo, 0) AS SoLuongHienCo,
            ISNULL(tk.SoLuongDangGiu, 0) AS SoLuongDangGiu,
            ISNULL(tk.SoLuongHienCo - tk.SoLuongDangGiu, 0) AS KhaDung,
            sp.TenSP
     FROM dbo.PhienBanSanPham AS pb
     JOIN dbo.SanPham AS sp ON sp.MaSP = pb.MaSP
     LEFT JOIN dbo.TonKho AS tk ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
     WHERE pb.MaSP = @id ORDER BY pb.STT`,
    { id: { type: sql.Int, value: maSP } }
  );
}

export async function getProductPlain(maSP: number) {
  const rows = await query<{
    MaSP: number;
    MaDM: number;
    TenSP: string;
    MoTa: string | null;
    ChatLieu: string | null;
    GiaNiemYet: number;
    TrangThai: string;
  }>("SELECT MaSP, MaDM, TenSP, MoTa, ChatLieu, GiaNiemYet, TrangThai FROM dbo.SanPham WHERE MaSP = @id", {
    id: { type: sql.Int, value: maSP },
  });
  return rows[0] || null;
}
