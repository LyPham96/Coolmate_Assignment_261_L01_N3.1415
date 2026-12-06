-- ============================================================
-- MUC 2.2.2: TRIGGER TINH TOAN THUOC TINH DAN XUAT
-- Bang: dbo.DonHang (TongGiaTriHang, SoTienThanhToan)
-- Phu thuoc: dbo.ChiTietDonHang (SoLuong, DonGiaMua)
-- ============================================================

-- 0. Bo sung 2 cot dan xuat vao bang DonHang neu chua co
IF COL_LENGTH('dbo.DonHang', 'TongGiaTriHang') IS NULL
BEGIN
    ALTER TABLE dbo.DonHang
    ADD TongGiaTriHang DECIMAL(18,0) NOT NULL
        CONSTRAINT DF_DonHang_TongGiaTriHang DEFAULT 0;
END;

IF COL_LENGTH('dbo.DonHang', 'SoTienThanhToan') IS NULL
BEGIN
    ALTER TABLE dbo.DonHang
    ADD SoTienThanhToan DECIMAL(18,0) NOT NULL
        CONSTRAINT DF_DonHang_SoTienThanhToan DEFAULT 0;
END;
GO

-- Dong bo gia tri cho du lieu DonHang da ton tai truoc khi tao trigger
WITH TongHangHienCo AS (
    SELECT
        dh.MaDon,
        ISNULL(SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua), 0) AS TongGiaTriHang
    FROM dbo.DonHang AS dh
    LEFT JOIN dbo.ChiTietDonHang AS ct
        ON ct.MaDon = dh.MaDon
    GROUP BY dh.MaDon
)
UPDATE dh
SET
    dh.TongGiaTriHang = th.TongGiaTriHang,
    dh.SoTienThanhToan = CASE
        WHEN th.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia < 0 THEN 0
        ELSE th.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
    END
FROM dbo.DonHang AS dh
INNER JOIN TongHangHienCo AS th
    ON th.MaDon = dh.MaDon;
GO

-- 1. Trigger tren dbo.ChiTietDonHang (AFTER INSERT, UPDATE, DELETE)
-- Tinh lai TongGiaTriHang truoc, sau do tinh SoTienThanhToan cho cac don bi anh huong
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
        SELECT
            d.MaDon,
            ISNULL(SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua), 0) AS TongGiaTriHang
        FROM DonBiAnhHuong AS d
        LEFT JOIN dbo.ChiTietDonHang AS ct
            ON ct.MaDon = d.MaDon
        GROUP BY d.MaDon
    )
    UPDATE dh
    SET
        dh.TongGiaTriHang = t.TongGiaTriHang,
        dh.SoTienThanhToan = CASE
            WHEN t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia < 0 THEN 0
            ELSE t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
        END
    FROM dbo.DonHang AS dh
    INNER JOIN TongHangMoi AS t
        ON t.MaDon = dh.MaDon;
END;
GO

-- 2. Trigger tren dbo.DonHang (AFTER INSERT, UPDATE)
-- Khoi tao tien khi tao don moi va tinh lai khi sua PhiVanChuyen / GiaTriGiamGia
CREATE OR ALTER TRIGGER dbo.trg_CapNhatTien_DonHang
ON dbo.DonHang
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Tranh chay lai khi bi goi long tu trigger cua ChiTietDonHang hoac de quy
    IF TRIGGER_NESTLEVEL() > 1
        RETURN;

    -- Neu la UPDATE ma khong doi phi, giam gia hay 2 cot dan xuat thi bo qua
    IF EXISTS (SELECT 1 FROM deleted)
       AND NOT (
           UPDATE(PhiVanChuyen)
           OR UPDATE(GiaTriGiamGia)
           OR UPDATE(TongGiaTriHang)
           OR UPDATE(SoTienThanhToan)
       )
        RETURN;

    WITH TongHangThucTe AS (
        SELECT
            i.MaDon,
            ISNULL(SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua), 0) AS TongGiaTriHang
        FROM inserted AS i
        LEFT JOIN dbo.ChiTietDonHang AS ct
            ON ct.MaDon = i.MaDon
        GROUP BY i.MaDon
    )
    UPDATE dh
    SET
        dh.TongGiaTriHang = t.TongGiaTriHang,
        dh.SoTienThanhToan = CASE
            WHEN t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia < 0 THEN 0
            ELSE t.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
        END
    FROM dbo.DonHang AS dh
    INNER JOIN TongHangThucTe AS t
        ON t.MaDon = dh.MaDon;
END;
GO

-- ============================================================
-- KICH BAN KIEM THU MINH HOA (CHAY DE CHUP ANH BAO CAO)
-- ============================================================

-- Kich ban 1 (Chup anh minh chung chinh - giong Hinh 13 mau)
SET XACT_ABORT OFF;
BEGIN TRANSACTION;

-- Buoc 1: Tao don hang moi (Phi = 20000, Giam = 10000)
-- Du kien: TongGiaTriHang = 0, SoTienThanhToan = 10000
INSERT INTO dbo.DonHang (
    MaDon, NgayDat, PhiVanChuyen, GiaTriGiamGia,
    TenNguoiNhan, SDTNguoiNhan, DiaChiGiao, TrangThai, MaKH
)
VALUES (
    9001, '2026-10-20 11:00:00', 20000, 10000,
    N'Nguyen Van Test', N'0909123456', N'TP.HCM', N'CHO_XAC_NHAN', NULL
);

-- Buoc 2: Them 2 ao thun (MaSP = 1, STTPB = 1, DonGiaMua = 180000)
-- Du kien: TongGiaTriHang = 360000, SoTienThanhToan = 360000 + 20000 - 10000 = 370000
INSERT INTO dbo.ChiTietDonHang (MaDon, STT, MaSP, STTPB, SoLuong, DonGiaMua)
VALUES (9001, 1, 1, 1, 2, 180000);

-- Buoc 3: Cap nhat so luong tu 2 len 3
-- Du kien: TongGiaTriHang = 540000, SoTienThanhToan = 540000 + 20000 - 10000 = 550000
UPDATE dbo.ChiTietDonHang
SET SoLuong = 3
WHERE MaDon = 9001 AND STT = 1;

-- Buoc 4: Lay ket qua cuoi cung de chup anh bao cao
SELECT MaDon, PhiVanChuyen, GiaTriGiamGia, TongGiaTriHang, SoTienThanhToan
FROM dbo.DonHang
WHERE MaDon = 9001;

-- Kiem tra them thao tac DELETE chi tiet don hang (neu muon test du 3 DML)
-- DELETE FROM dbo.ChiTietDonHang WHERE MaDon = 9001 AND STT = 1;
-- SELECT MaDon, PhiVanChuyen, GiaTriGiamGia, TongGiaTriHang, SoTienThanhToan
-- FROM dbo.DonHang WHERE MaDon = 9001; -- Du kien quay ve 0 va 10000

ROLLBACK TRANSACTION;
GO