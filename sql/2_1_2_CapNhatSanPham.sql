-- CO2013 - BTL2 - Mục 2.1.2: Thủ tục cập nhật sản phẩm
-- Đã đối chiếu với schema demo 5 bảng; chưa xác nhận schema chính thức 26 bảng.
-- Chạy trong database BTL2 đã khởi tạo, không chạy trong master.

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

    -- 1. Chuẩn hóa dữ liệu đầu vào
    SET @TenSP = LTRIM(RTRIM(@TenSP));
    SET @MoTa = LTRIM(RTRIM(@MoTa));
    SET @ChatLieu = LTRIM(RTRIM(@ChatLieu));
    SET @TrangThai = UPPER(LTRIM(RTRIM(@TrangThai)));

    -- 2. Kiểm tra dữ liệu đầu vào (thống nhất với mục 2.1.1)
    -- Đã khớp bản demo SQL Server; TODO_CHUONG1: xác nhận lại DDL chính thức.
    IF @MaSP IS NULL OR @MaSP <= 0
        THROW 51101, N'Mã sản phẩm phải là số nguyên dương.', 1;

    IF @TenSP IS NULL OR DATALENGTH(@TenSP) NOT BETWEEN 2 AND 240
        THROW 51102, N'Tên sản phẩm rỗng hoặc vượt giới hạn 120 đơn vị UTF-16.', 1;

    IF @MoTa IS NULL OR DATALENGTH(@MoTa) NOT BETWEEN 2 AND 1000
        THROW 51103, N'Mô tả rỗng hoặc vượt giới hạn 500 đơn vị UTF-16.', 1;

    IF @ChatLieu IS NULL OR DATALENGTH(@ChatLieu) NOT BETWEEN 2 AND 240
        THROW 51104, N'Chất liệu rỗng hoặc vượt giới hạn 120 đơn vị UTF-16.', 1;

    IF @GiaNiemYet IS NULL OR @GiaNiemYet <= 0
       OR @GiaNiemYet <> FLOOR(@GiaNiemYet)
       OR @GiaNiemYet > 999999999999999999
        THROW 51105, N'Giá phải là số đồng nguyên dương, tối đa 18 chữ số.', 1;

    -- Hai trạng thái dưới đây đã khớp bản demo; xác nhận lại khi có DDL chính thức.
    IF @TrangThai IS NULL OR @TrangThai NOT IN (N'DANG_BAN', N'NGUNG_BAN')
        THROW 51108, N'Trạng thái kinh doanh không hợp lệ.', 1;

    -- 3. Kiểm tra và cập nhật trong cùng giao dịch.
    -- Nếu bên gọi đã mở transaction, bên gọi chịu trách nhiệm COMMIT/ROLLBACK.
    DECLARE @TuMoGiaoDich BIT = 0;

    BEGIN TRY
        IF @@TRANCOUNT = 0
        BEGIN
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            SET @TuMoGiaoDich = 1;
        END;

        -- 3.1. Kiểm tra sản phẩm tồn tại và khóa đến cuối giao dịch
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.SanPham WITH (UPDLOCK, HOLDLOCK)
            WHERE MaSP = @MaSP
        )
            THROW 51107, N'Mã sản phẩm không tồn tại.', 1;

        -- 3.2. Kiểm tra danh mục mới tồn tại
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.DanhMuc WITH (HOLDLOCK)
            WHERE MaDM = @MaDM
        )
            THROW 51106, N'Mã danh mục không tồn tại.', 1;

        -- 3.3. Kiểm tra ràng buộc liên bảng theo BTL1
        -- MaSP và GiaBan đã xác nhận trong bản demo; đối chiếu lại với DDL chính thức.
        -- TODO_CHUONG2: phối hợp trigger bảo vệ ràng buộc khi sửa giá biến thể.
        IF EXISTS (
            SELECT 1
            FROM dbo.PhienBanSanPham WITH (HOLDLOCK)
            WHERE MaSP = @MaSP AND GiaBan > @GiaNiemYet
        )
            THROW 51109, N'Giá niêm yết mới thấp hơn giá bán của phiên bản sản phẩm.', 1;

        -- 4. Cập nhật một sản phẩm, giữ nguyên MaSP và NgayTao.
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
