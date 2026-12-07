-- CO2013 - BTL2 - Muc 2.1.1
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
