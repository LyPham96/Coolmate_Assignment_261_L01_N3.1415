-- CO2013 - BTL2 - Chuong 2
-- Thu tuc, ham va trigger (nguon: cac file .sql trong repo, bo dong USE database demo).

-- ============================================================
-- 2.1.1. Them san pham
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_ThemSanPham
    @MaSP int, @MaDM int,
    @TenSP nvarchar(max), @MoTa nvarchar(max),
    @ChatLieu nvarchar(max), @GiaNiemYet decimal(38,10)
AS
BEGIN
    SET NOCOUNT ON;
    SET @TenSP = LTRIM(RTRIM(@TenSP));
    SET @MoTa = LTRIM(RTRIM(@MoTa));
    SET @ChatLieu = LTRIM(RTRIM(@ChatLieu));

    IF @MaSP IS NULL OR @MaSP <= 0
        THROW 51001, N'Ma san pham phai la so nguyen duong.', 1;
    IF @TenSP IS NULL OR DATALENGTH(@TenSP) NOT BETWEEN 2 AND 240
        THROW 51002, N'Ten rong hoac vuot gioi han 120.', 1;
    IF @MoTa IS NULL OR DATALENGTH(@MoTa) NOT BETWEEN 2 AND 1000
        THROW 51003, N'Mo ta rong hoac vuot gioi han 500.', 1;
    IF @ChatLieu IS NULL OR DATALENGTH(@ChatLieu) NOT BETWEEN 2 AND 240
        THROW 51004, N'Chat lieu rong hoac vuot gioi han 120.', 1;
    IF @GiaNiemYet IS NULL OR @GiaNiemYet <= 0
       OR @GiaNiemYet <> FLOOR(@GiaNiemYet)
       OR @GiaNiemYet > 999999999999999999
        THROW 51005, N'Gia phai la so dong nguyen duong, toi da 18 chu so.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.DanhMuc WHERE MaDM = @MaDM)
        THROW 51006, N'Ma danh muc khong ton tai.', 1;

    BEGIN TRY
        INSERT INTO dbo.SanPham
            (MaSP, MaDM, TenSP, MoTa, ChatLieu, GiaNiemYet, NgayTao, TrangThai)
        VALUES
            (@MaSP, @MaDM, @TenSP, @MoTa, @ChatLieu,
             @GiaNiemYet, CONVERT(date, GETDATE()), N'DANG_BAN');
    END TRY
    BEGIN CATCH
        IF ERROR_NUMBER() IN (2601, 2627)
            THROW 51007, N'Ma san pham da duoc su dung.', 1;
        IF ERROR_NUMBER() = 547 AND NOT EXISTS
            (SELECT 1 FROM dbo.DanhMuc WHERE MaDM = @MaDM)
            THROW 51006, N'Ma danh muc khong con ton tai.', 1;
        THROW;
    END CATCH;
END;
GO

-- ============================================================
-- 2.1.2. Cap nhat san pham
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_CapNhatSanPham
    @MaSP INT,
    @MaDM INT,
    @TenSP NVARCHAR(MAX),
    @MoTa NVARCHAR(MAX),
    @ChatLieu NVARCHAR(MAX),
    @GiaNiemYet DECIMAL(38,10),
    @TrangThai NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET @TenSP = LTRIM(RTRIM(@TenSP));
    SET @MoTa = LTRIM(RTRIM(@MoTa));
    SET @ChatLieu = LTRIM(RTRIM(@ChatLieu));
    SET @TrangThai = UPPER(LTRIM(RTRIM(@TrangThai)));

    IF @MaSP IS NULL OR @MaSP <= 0
        THROW 51101, N'Ma san pham phai la so nguyen duong.', 1;
    IF @TenSP IS NULL OR DATALENGTH(@TenSP) NOT BETWEEN 2 AND 240
        THROW 51102, N'Ten san pham rong hoac vuot gioi han 120 don vi UTF-16.', 1;
    IF @MoTa IS NULL OR DATALENGTH(@MoTa) NOT BETWEEN 2 AND 1000
        THROW 51103, N'Mo ta rong hoac vuot gioi han 500 don vi UTF-16.', 1;
    IF @ChatLieu IS NULL OR DATALENGTH(@ChatLieu) NOT BETWEEN 2 AND 240
        THROW 51104, N'Chat lieu rong hoac vuot gioi han 120 don vi UTF-16.', 1;
    IF @GiaNiemYet IS NULL OR @GiaNiemYet <= 0
       OR @GiaNiemYet <> FLOOR(@GiaNiemYet)
       OR @GiaNiemYet > 999999999999999999
        THROW 51105, N'Gia phai la so dong nguyen duong, toi da 18 chu so.', 1;
    IF @TrangThai IS NULL OR @TrangThai NOT IN (N'DANG_BAN', N'NGUNG_BAN')
        THROW 51108, N'Trang thai kinh doanh khong hop le.', 1;

    DECLARE @TuMoGiaoDich BIT = 0;

    BEGIN TRY
        IF @@TRANCOUNT = 0
        BEGIN
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            SET @TuMoGiaoDich = 1;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.SanPham WITH (UPDLOCK, HOLDLOCK) WHERE MaSP = @MaSP
        )
            THROW 51107, N'Ma san pham khong ton tai.', 1;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.DanhMuc WITH (HOLDLOCK) WHERE MaDM = @MaDM
        )
            THROW 51106, N'Ma danh muc khong ton tai.', 1;

        IF EXISTS (
            SELECT 1 FROM dbo.PhienBanSanPham WITH (HOLDLOCK)
            WHERE MaSP = @MaSP AND GiaBan > @GiaNiemYet
        )
            THROW 51109, N'Gia niem yet moi thap hon gia ban cua phien ban san pham.', 1;

        UPDATE dbo.SanPham
        SET MaDM = @MaDM,
            TenSP = @TenSP,
            MoTa = @MoTa,
            ChatLieu = @ChatLieu,
            GiaNiemYet = @GiaNiemYet,
            TrangThai = @TrangThai
        WHERE MaSP = @MaSP;

        IF @TuMoGiaoDich = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @TuMoGiaoDich = 1 AND XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

-- ============================================================
-- 2.1.3. Xoa san pham
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_XoaSanPham
    @MaSP INT
AS
BEGIN
    SET NOCOUNT ON;

    IF @MaSP IS NULL OR @MaSP <= 0
        THROW 51201, N'Ma san pham phai la so nguyen duong.', 1;

    DECLARE @TuMoGiaoDich BIT = 0;

    BEGIN TRY
        IF @@TRANCOUNT = 0
        BEGIN
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            SET @TuMoGiaoDich = 1;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.SanPham WITH (UPDLOCK, HOLDLOCK) WHERE MaSP = @MaSP
        )
            THROW 51202, N'Ma san pham khong ton tai.', 1;

        IF EXISTS (SELECT 1 FROM dbo.PhienBanSanPham WITH (HOLDLOCK) WHERE MaSP = @MaSP)
            THROW 51203, N'San pham con phien ban. Khong the xoa; co the chuyen sang ngung ban.', 1;

        IF EXISTS (SELECT 1 FROM dbo.HinhAnhSanPham WITH (HOLDLOCK) WHERE MaSP = @MaSP)
            THROW 51204, N'San pham con hinh anh lien ket. Khong the xoa.', 1;

        DELETE FROM dbo.SanPham WHERE MaSP = @MaSP;

        IF @TuMoGiaoDich = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        DECLARE @MaLoi INT = ERROR_NUMBER();
        IF @TuMoGiaoDich = 1 AND XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        IF @MaLoi = 547
            THROW 51205, N'Khong the xoa san pham do vi pham rang buoc du lieu.', 1;
        THROW;
    END CATCH;
END;
GO

-- ============================================================
-- 2.3.1. Loc san pham
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_LocSanPham
    @TuKhoa NVARCHAR(120) = NULL,
    @MaDM INT = NULL,
    @GiaTu DECIMAL(18,0) = NULL,
    @GiaDen DECIMAL(18,0) = NULL,
    @TrangThai NVARCHAR(20) = NULL,
    @KichCo NVARCHAR(20) = NULL,
    @MauSac NVARCHAR(60) = NULL,
    @TonKhaDungToiThieu INT = NULL
AS
BEGIN
    SELECT sp.MaSP, sp.MaDM, dm.TenDM, sp.TenSP,
           sp.MoTa, sp.ChatLieu, sp.GiaNiemYet,
           sp.NgayTao, sp.TrangThai
    FROM dbo.SanPham AS sp
    INNER JOIN dbo.DanhMuc AS dm ON dm.MaDM = sp.MaDM
    WHERE (@TuKhoa IS NULL
           OR CHARINDEX(LTRIM(RTRIM(@TuKhoa)), sp.TenSP) > 0
           OR LTRIM(RTRIM(@TuKhoa)) = N'')
      AND (@MaDM IS NULL OR sp.MaDM = @MaDM)
      AND (@GiaTu IS NULL OR sp.GiaNiemYet >= @GiaTu)
      AND (@GiaDen IS NULL OR sp.GiaNiemYet <= @GiaDen)
      AND (@TrangThai IS NULL OR sp.TrangThai = @TrangThai)
      AND (@GiaTu IS NULL OR @GiaTu >= 0)
      AND (@GiaDen IS NULL OR @GiaDen >= 0)
      AND (@GiaTu IS NULL OR @GiaDen IS NULL OR @GiaTu <= @GiaDen)
      AND (@TonKhaDungToiThieu IS NULL OR @TonKhaDungToiThieu >= 0)
      AND (
          (@KichCo IS NULL AND @MauSac IS NULL
           AND @TonKhaDungToiThieu IS NULL)
          OR EXISTS (
              SELECT 1
              FROM dbo.PhienBanSanPham AS pb
              LEFT JOIN dbo.TonKho AS tk
                  ON tk.MaSP = pb.MaSP AND tk.STTPB = pb.STT
              WHERE pb.MaSP = sp.MaSP
                AND (@KichCo IS NULL OR pb.KichCo = @KichCo)
                AND (@MauSac IS NULL OR pb.MauSac = @MauSac)
                AND (@TonKhaDungToiThieu IS NULL
                     OR (tk.MaTon IS NOT NULL
                         AND tk.SoLuongHienCo - tk.SoLuongDangGiu >= @TonKhaDungToiThieu))
          )
      )
    ORDER BY sp.GiaNiemYet ASC, sp.MaSP ASC;
END;
GO

-- ============================================================
-- 2.3.2. Thong ke chi tieu khach hang
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_ThongKeChiTieuKhachHang
    @TuNgay DATETIME2 = NULL,
    @DenNgay DATETIME2 = NULL,
    @MucChiTieuToiThieu DECIMAL(18,0) = 0
AS
BEGIN
    SET NOCOUNT ON;

    WITH TienHangTheoDon AS (
        SELECT ct.MaDon,
               SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua) AS TongGiaTriHang
        FROM dbo.ChiTietDonHang AS ct
        GROUP BY ct.MaDon
    )
    SELECT
        kh.MaKH,
        CONCAT_WS(N' ', tk.Ho, NULLIF(LTRIM(RTRIM(tk.TenDem)), N''), tk.Ten) AS HoTen,
        tk.Email,
        htv.TenHang,
        COUNT(dh.MaDon) AS SoLuongDonHang,
        SUM(th.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia) AS TongChiTieu
    FROM dbo.KhachHang AS kh
    INNER JOIN dbo.TaiKhoan AS tk ON tk.MaTK = kh.MaKH
    INNER JOIN dbo.HangThanhVien AS htv ON htv.MaHang = kh.MaHang
    INNER JOIN dbo.DonHang AS dh ON dh.MaKH = kh.MaKH
    INNER JOIN TienHangTheoDon AS th ON th.MaDon = dh.MaDon
    WHERE dh.TrangThai = N'HOAN_THANH'
      AND (@TuNgay IS NULL OR dh.HoanThanhLuc >= @TuNgay)
      AND (@DenNgay IS NULL OR dh.HoanThanhLuc <= @DenNgay)
      AND (@TuNgay IS NULL OR @DenNgay IS NULL OR @TuNgay <= @DenNgay)
      AND (@MucChiTieuToiThieu IS NULL OR @MucChiTieuToiThieu >= 0)
    GROUP BY kh.MaKH, tk.Ho, tk.TenDem, tk.Ten, tk.Email, htv.TenHang
    HAVING @MucChiTieuToiThieu IS NULL
        OR SUM(th.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia) >= @MucChiTieuToiThieu
    ORDER BY TongChiTieu DESC, SoLuongDonHang DESC, kh.MaKH ASC;
END;
GO

-- ============================================================
-- 2.4.1. Ham tinh tong doanh thu (con tro)
-- ============================================================
CREATE OR ALTER FUNCTION dbo.fn_TinhTongDoanhThu
(
    @TuNgay DATE,
    @DenNgay DATE
)
RETURNS DECIMAL(38,0)
AS
BEGIN
    IF @TuNgay IS NULL OR @DenNgay IS NULL OR @TuNgay > @DenNgay
        RETURN NULL;

    DECLARE @CanTren DATETIME2(7) = NULL;
    IF @DenNgay < CONVERT(DATE, '99991231', 112)
        SET @CanTren = DATEADD(DAY, 1, CONVERT(DATETIME2(7), @DenNgay));

    DECLARE @MaDon INT;
    DECLARE @TienHang DECIMAL(38,0);
    DECLARE @PhiVanChuyen DECIMAL(18,0);
    DECLARE @GiamGia DECIMAL(18,0);
    DECLARE @TienDon DECIMAL(38,0);
    DECLARE @TongDoanhThu DECIMAL(38,0) = 0;
    DECLARE @DuLieuHopLe BIT = 1;

    DECLARE cur_DonHang CURSOR LOCAL FORWARD_ONLY STATIC READ_ONLY FOR
        SELECT dh.MaDon,
               SUM(CONVERT(DECIMAL(10,0), ct.SoLuong) * ct.DonGiaMua),
               dh.PhiVanChuyen, dh.GiaTriGiamGia
        FROM dbo.DonHang AS dh
        LEFT JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = dh.MaDon
        WHERE dh.TrangThai = N'HOAN_THANH'
          AND dh.HoanThanhLuc >= @TuNgay
          AND (@CanTren IS NULL OR dh.HoanThanhLuc < @CanTren)
        GROUP BY dh.MaDon, dh.PhiVanChuyen, dh.GiaTriGiamGia;

    OPEN cur_DonHang;
    FETCH NEXT FROM cur_DonHang INTO @MaDon, @TienHang, @PhiVanChuyen, @GiamGia;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        IF @TienHang IS NULL OR @TienHang <= 0
           OR @PhiVanChuyen IS NULL OR @PhiVanChuyen < 0
           OR @GiamGia IS NULL OR @GiamGia < 0
        BEGIN
            SET @DuLieuHopLe = 0;
            BREAK;
        END;

        SET @TienDon = @TienHang + @PhiVanChuyen - @GiamGia;
        IF @TienDon < 0
        BEGIN
            SET @DuLieuHopLe = 0;
            BREAK;
        END;

        SET @TongDoanhThu = @TongDoanhThu + @TienDon;
        FETCH NEXT FROM cur_DonHang INTO @MaDon, @TienHang, @PhiVanChuyen, @GiamGia;
    END;

    CLOSE cur_DonHang;
    DEALLOCATE cur_DonHang;

    IF @DuLieuHopLe = 0
        RETURN NULL;

    RETURN @TongDoanhThu;
END;
GO

-- ============================================================
-- 2.2.1. Trigger kiem tra rang buoc nghiep vu
-- ============================================================
CREATE OR ALTER TRIGGER dbo.trg_KiemTraGiaBan_PhienBanSanPham
ON dbo.PhienBanSanPham
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM inserted)
        RETURN;

    IF EXISTS (
        SELECT 1
        FROM inserted AS i
        INNER JOIN dbo.SanPham AS sp ON sp.MaSP = i.MaSP
        WHERE i.GiaBan > sp.GiaNiemYet
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52001, N'LOI: Gia ban cua phien ban san pham khong duoc vuot qua gia niem yet cua san pham.', 1;
    END;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_KiemTraGiaNiemYet_SanPham
ON dbo.SanPham
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM inserted) OR NOT UPDATE(GiaNiemYet)
        RETURN;

    IF EXISTS (
        SELECT 1
        FROM inserted AS i
        INNER JOIN dbo.PhienBanSanPham AS pb ON pb.MaSP = i.MaSP
        WHERE pb.GiaBan > i.GiaNiemYet
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52002, N'LOI: Gia niem yet moi khong duoc thap hon gia ban cua phien ban san pham hien co.', 1;
    END;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_KiemTraDanhGia_DonHoanThanh
ON dbo.DanhGia
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM inserted)
        RETURN;

    IF EXISTS (
        SELECT 1
        FROM inserted AS i
        INNER JOIN dbo.DonHang AS dh ON dh.MaDon = i.MaDon
        WHERE dh.TrangThai <> N'HOAN_THANH'
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52003, N'LOI: Chi duoc danh gia dong hang cua don da hoan thanh.', 1;
    END;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_KiemTraDiem_BienDongDiem
ON dbo.BienDongDiem
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM (SELECT MaKH, SUM(SoLuongDiem) AS SoDu FROM dbo.BienDongDiem GROUP BY MaKH) AS x
        WHERE x.SoDu < 0
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52004, N'LOI: So diem hien co cua khach hang khong duoc am.', 1;
    END;
END;
GO

-- ============================================================
-- 2.2.2. Trigger tinh toan thuoc tinh dan xuat
-- ============================================================
CREATE OR ALTER TRIGGER dbo.trg_CapNhatTien_ChiTietDonHang
ON dbo.ChiTietDonHang
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    WITH DonBiAnhHuong AS (
        SELECT MaDon FROM inserted
        UNION
        SELECT MaDon FROM deleted
    ),
    TongHangMoi AS (
        SELECT d.MaDon,
               ISNULL(SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua), 0) AS TongGiaTriHang
        FROM DonBiAnhHuong AS d
        LEFT JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = d.MaDon
        GROUP BY d.MaDon
    )
    UPDATE dh
    SET dh.TongGiaTriHang = t.TongGiaTriHang,
        dh.SoTienThanhToan = CASE
            WHEN t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia < 0 THEN 0
            ELSE t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
        END
    FROM dbo.DonHang AS dh
    INNER JOIN TongHangMoi AS t ON t.MaDon = dh.MaDon;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_CapNhatTien_DonHang
ON dbo.DonHang
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF TRIGGER_NESTLEVEL() > 1
        RETURN;

    IF EXISTS (SELECT 1 FROM deleted)
       AND NOT (UPDATE(PhiVanChuyen) OR UPDATE(GiaTriGiamGia)
                OR UPDATE(TongGiaTriHang) OR UPDATE(SoTienThanhToan))
        RETURN;

    WITH TongHangThucTe AS (
        SELECT i.MaDon,
               ISNULL(SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua), 0) AS TongGiaTriHang
        FROM inserted AS i
        LEFT JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = i.MaDon
        GROUP BY i.MaDon
    )
    UPDATE dh
    SET dh.TongGiaTriHang = t.TongGiaTriHang,
        dh.SoTienThanhToan = CASE
            WHEN t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia < 0 THEN 0
            ELSE t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
        END
    FROM dbo.DonHang AS dh
    INNER JOIN TongHangThucTe AS t ON t.MaDon = dh.MaDon;
END;
GO
