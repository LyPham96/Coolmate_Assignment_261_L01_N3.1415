-- CO2013 - BTL2 - Mục 2.1.3: Thủ tục xóa sản phẩm
-- Chính sách đề xuất: chỉ xóa vật lý khi không có dữ liệu phụ thuộc.
-- Đã đối chiếu schema demo 5 bảng; chưa kiểm thử trên SQL Server.
-- Chọn đúng database BTL2 trước khi chạy, không chạy trong master.

CREATE OR ALTER PROCEDURE dbo.usp_XoaSanPham
    @MaSP INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Kiểm tra dữ liệu đầu vào
    IF @MaSP IS NULL OR @MaSP <= 0
        THROW 51201, N'Mã sản phẩm phải là số nguyên dương.', 1;

    DECLARE @TuMoGiaoDich BIT = 0;

    BEGIN TRY
        IF @@TRANCOUNT = 0
        BEGIN
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            SET @TuMoGiaoDich = 1;
        END;

        -- 2. Kiểm tra sản phẩm tồn tại
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.SanPham WITH (UPDLOCK, HOLDLOCK)
            WHERE MaSP = @MaSP
        )
            THROW 51202, N'Mã sản phẩm không tồn tại.', 1;

        -- 3. Kiểm tra dữ liệu phụ thuộc trực tiếp
        IF EXISTS (
            SELECT 1
            FROM dbo.PhienBanSanPham WITH (HOLDLOCK)
            WHERE MaSP = @MaSP
        )
            THROW 51203, N'Sản phẩm còn phiên bản. Không thể xóa; có thể chuyển sang ngừng bán.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.HinhAnhSanPham WITH (HOLDLOCK)
            WHERE MaSP = @MaSP
        )
            THROW 51204, N'Sản phẩm còn hình ảnh liên kết. Không thể xóa.', 1;

        -- TODO_CHUONG1: bổ sung kiểm tra YeuThich và mọi FK trực tiếp khác
        -- theo DDL chính thức. Rà soát các FK ON DELETE CASCADE, SET NULL,
        -- SET DEFAULT và trigger DELETE để giữ đúng chính sách không xóa
        -- hoặc thay đổi dữ liệu phụ thuộc. TonKho/ChiTietDonHang tham chiếu
        -- phiên bản nên đã được bảo vệ gián tiếp nếu FK được duy trì.

        -- 4. Chỉ xóa dòng sản phẩm, không xóa bảng con
        DELETE FROM dbo.SanPham
        WHERE MaSP = @MaSP;

        IF @TuMoGiaoDich = 1
            COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        DECLARE @MaLoi INT = ERROR_NUMBER();

        IF @TuMoGiaoDich = 1 AND XACT_STATE() <> 0
            ROLLBACK TRANSACTION;

        -- Lỗi ràng buộc của SQL Server: lớp bảo vệ bổ sung.
        IF @MaLoi = 547
            THROW 51205, N'Không thể xóa sản phẩm do vi phạm ràng buộc dữ liệu.', 1;

        THROW;
    END CATCH;
END;
GO
