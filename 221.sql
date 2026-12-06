-- ============================================================
-- MUC 2.2.1: TRIGGER KIEM TRA RANG BUOC NGHIEP VU
-- Rang buoc: PhienBanSanPham.GiaBan <= SanPham.GiaNiemYet
-- ============================================================

-- 1. Trigger tren bang PhienBanSanPham (chan khi INSERT / UPDATE gia ban vuot gia niem yet)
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
        INNER JOIN dbo.SanPham AS sp
            ON sp.MaSP = i.MaSP
        WHERE i.GiaBan > sp.GiaNiemYet
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52001, N'LOI: Gia ban cua phien ban san pham khong duoc vuot qua gia niem yet cua san pham.', 1;
    END;
END;
GO

-- 2. Trigger tren bang SanPham (chan khi UPDATE truc tiep GiaNiemYet thap hon GiaBan hien co)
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
        INNER JOIN dbo.PhienBanSanPham AS pb
            ON pb.MaSP = i.MaSP
        WHERE pb.GiaBan > i.GiaNiemYet
    )
    BEGIN
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW 52002, N'LOI: Gia niem yet moi khong duoc thap hon gia ban cua phien ban san pham hien co.', 1;
    END;
END;
GO

-- ============================================================
-- KICH BAN KIEM THU MINH HOA (CHAY DE CHUP ANH BAO CAO)
-- Du lieu mau: MaSP = 1 (Ao thun co tron), GiaNiemYet = 199000,
--              Phien ban STT = 1 (SP1-M-DEN), GiaBan = 180000
-- ============================================================

-- Kich ban 1 (Chup anh minh chung chinh): Them phien ban co GiaBan = 250000 > 199000 -> Bi chan (Loi 52001)
INSERT INTO dbo.PhienBanSanPham (
    MaSP, STT, SKU, KichCo, MauSac, GiaBan, TrangThai
)
VALUES (
    1,                  -- Ma san pham co san (GiaNiemYet = 199000)
    99,                 -- STT tam de test
    N'SP1-XL-TEST',     -- SKU duy nhat
    N'XL',              -- Kich co
    N'Xanh Navy',       -- Mau sac
    250000,             -- Gia ban vuot gia niem yet -> Trigger se chan
    N'DANG_BAN'         -- Trang thai
);
GO

-- Kich ban 2: Cap nhat GiaBan cua phien ban STT = 1 len 220000 > 199000 -> Bi chan (Loi 52001)
UPDATE dbo.PhienBanSanPham
SET GiaBan = 220000
WHERE MaSP = 1 AND STT = 1;
GO

-- Kich ban 3: Ha truc tiep GiaNiemYet cua MaSP = 1 xuong 150000 < 180000 -> Bi chan (Loi 52002)
UPDATE dbo.SanPham
SET GiaNiemYet = 150000
WHERE MaSP = 1;
GO

-- Kich ban 4 (Hop le): Them phien ban co GiaBan = 199000 (bang gia niem yet) -> Thanh cong (co ROLLBACK giu sach data)
BEGIN TRANSACTION;
INSERT INTO dbo.PhienBanSanPham (
    MaSP, STT, SKU, KichCo, MauSac, GiaBan, TrangThai
)
VALUES (
    1, 99, N'SP1-XL-TEST', N'XL', N'Xanh Navy', 199000, N'DANG_BAN'
);
SELECT MaSP, STT, SKU, GiaBan
FROM dbo.PhienBanSanPham
WHERE MaSP = 1 AND STT = 99;
ROLLBACK TRANSACTION;
GO