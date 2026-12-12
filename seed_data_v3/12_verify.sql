IF (SELECT COUNT_BIG(*) FROM dbo.[QuyenHan]) <> 8 THROW 52101, N'Unexpected count: QuyenHan', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[VaiTro]) <> 6 THROW 52101, N'Unexpected count: VaiTro', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[CoQuyen]) <> 20 THROW 52101, N'Unexpected count: CoQuyen', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[TaiKhoan]) <> 158 THROW 52101, N'Unexpected count: TaiKhoan', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[SoDienThoai]) <> 158 THROW 52101, N'Unexpected count: SoDienThoai', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[HangThanhVien]) <> 5 THROW 52101, N'Unexpected count: HangThanhVien', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[KhachHang]) <> 150 THROW 52101, N'Unexpected count: KhachHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[NhanVien]) <> 8 THROW 52101, N'Unexpected count: NhanVien', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[LichSuQuanLy]) <> 8 THROW 52101, N'Unexpected count: LichSuQuanLy', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[DiaChiGiaoHang]) <> 200 THROW 52101, N'Unexpected count: DiaChiGiaoHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[BienDongDiem]) <> 300 THROW 52101, N'Unexpected count: BienDongDiem', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[DanhMuc]) <> 15 THROW 52101, N'Unexpected count: DanhMuc', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[SanPham]) <> 100 THROW 52101, N'Unexpected count: SanPham', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[PhienBanSanPham]) <> 900 THROW 52101, N'Unexpected count: PhienBanSanPham', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[TonKho]) <> 900 THROW 52101, N'Unexpected count: TonKho', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[HinhAnhSanPham]) <> 100 THROW 52101, N'Unexpected count: HinhAnhSanPham', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[MaGiamGia]) <> 11 THROW 52101, N'Unexpected count: MaGiamGia', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[LuuMa]) <> 612 THROW 52101, N'Unexpected count: LuuMa', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[YeuThich]) <> 560 THROW 52101, N'Unexpected count: YeuThich', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[GioHang]) <> 150 THROW 52101, N'Unexpected count: GioHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[ChiTietGioHang]) <> 410 THROW 52101, N'Unexpected count: ChiTietGioHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[DonHang]) <> 500 THROW 52101, N'Unexpected count: DonHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[ChiTietDonHang]) <> 1500 THROW 52101, N'Unexpected count: ChiTietDonHang', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[ThanhToan]) <> 500 THROW 52101, N'Unexpected count: ThanhToan', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[DanhGia]) <> 200 THROW 52101, N'Unexpected count: DanhGia', 1;
IF (SELECT COUNT_BIG(*) FROM dbo.[YeuCauDoiTra]) <> 80 THROW 52101, N'Unexpected count: YeuCauDoiTra', 1;
IF EXISTS (SELECT 1 FROM dbo.DonHang d CROSS APPLY (SELECT SUM(CONVERT(decimal(18,0),c.SoLuong)*c.DonGiaMua) AS total FROM dbo.ChiTietDonHang c WHERE c.MaDon=d.MaDon) a WHERE d.TongGiaTriHang<>a.total OR d.SoTienThanhToan<>a.total+d.PhiVanChuyen-d.GiaTriGiamGia)
    THROW 52102, N'Order totals mismatch; check Chapter 2 triggers.', 1;
IF EXISTS (SELECT 1 FROM dbo.ThanhToan t JOIN dbo.DonHang d ON d.MaDon=t.MaDon WHERE t.SoTien<>d.SoTienThanhToan)
    THROW 52103, N'Payment amount mismatch.', 1;
IF EXISTS (SELECT 1 FROM dbo.PhienBanSanPham p JOIN dbo.SanPham s ON s.MaSP=p.MaSP WHERE p.GiaBan>s.GiaNiemYet)
    THROW 52104, N'Variant price mismatch.', 1;
IF EXISTS (SELECT 1 FROM dbo.TonKho k OUTER APPLY (SELECT SUM(c.SoLuong) AS qty FROM dbo.ChiTietDonHang c JOIN dbo.DonHang d ON d.MaDon=c.MaDon WHERE c.MaSP=k.MaSP AND c.STTPB=k.STTPB AND d.TrangThai IN (N'CHO_XAC_NHAN',N'DANG_CHUAN_BI',N'DANG_GIAO')) a WHERE k.SoLuongDangGiu<>COALESCE(a.qty,0))
    THROW 52105, N'Stock reservation mismatch.', 1;
IF EXISTS (SELECT MaKH FROM dbo.BienDongDiem GROUP BY MaKH HAVING SUM(SoLuongDiem)<0)
    THROW 52106, N'Negative points.', 1;

IF EXISTS (SELECT 1 FROM dbo.MaGiamGia g OUTER APPLY (SELECT COUNT(*) AS n FROM dbo.DonHang d WHERE d.MaGG=g.MaGG AND d.TrangThai<>N'DA_HUY') x WHERE g.SoLuotDaDung<>x.n) THROW 52107, N'Coupon usage mismatch.', 1;
IF EXISTS (SELECT 1 FROM dbo.SanPham s OUTER APPLY (SELECT COUNT(*) AS n FROM dbo.PhienBanSanPham p WHERE p.MaSP=s.MaSP) x WHERE x.n<>9) THROW 52108, N'Expected nine variants per product.', 1;
IF EXISTS (SELECT 1 FROM dbo.PhienBanSanPham p LEFT JOIN dbo.TonKho k ON k.MaSP=p.MaSP AND k.STTPB=p.STT WHERE k.MaTon IS NULL) THROW 52109, N'Missing inventory.', 1;
