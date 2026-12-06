-- CO2013 - BTL2 - Muc 2.4.1 - BAN DU THAO.
-- Chon database co DonHang va ChiTietDonHang truoc khi F5.
-- TODO_CHUONG1: xac nhan ten cot PhiVanChuyen, GiaTriGiamGia,
-- TrangThai, HoanThanhLuc, ma HOAN_THANH, kieu va nullability.
-- TODO_CHUONG2: doi soat thanh toan, hoan tien va quy tac hoan thanh.
-- Chi tieu: tong so phai tra cua don hoan thanh, truoc hoan tien.
CREATE OR ALTER FUNCTION dbo.fn_TinhTongDoanhThu
(
    @TuNgay DATE,
    @DenNgay DATE
)
RETURNS DECIMAL(38,0)
AS
BEGIN
    IF @TuNgay IS NULL OR @DenNgay IS NULL
       OR @TuNgay > @DenNgay
        RETURN NULL;

    -- Khoang ngay bao gom ca ngay ket thuc, khong mat gio phut.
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

    -- Mot dong ket qua cho moi don; khong nhan lap phi va giam gia.
    -- LEFT JOIN de phat hien don hoan thanh khong co chi tiet.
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
    FETCH NEXT FROM cur_DonHang
        INTO @MaDon, @TienHang, @PhiVanChuyen, @GiamGia;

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
        FETCH NEXT FROM cur_DonHang
            INTO @MaDon, @TienHang, @PhiVanChuyen, @GiamGia;
    END;

    CLOSE cur_DonHang;
    DEALLOCATE cur_DonHang;

    IF @DuLieuHopLe = 0
        RETURN NULL;

    RETURN @TongDoanhThu;
END;
GO
