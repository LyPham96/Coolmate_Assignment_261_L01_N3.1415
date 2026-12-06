/*
    Stored Procedure: usp_ThongKeChiTieuKhachHang

    LƯU Ý:
    - Procedure được viết dựa trên lược đồ database thiết kế.
    - Cần chạy sau khi Minh Anh hoàn thành file tạo bảng (Phần 1).
    - Cần đối chiếu lại tên bảng, tên cột và kiểu dữ liệu
      với database thực tế trước khi tích hợp.

    CÁC THÔNG TIN CẦN XÁC NHẬN:
    1. KhachHang: MaKH, MaHang
    2. TaiKhoan: MaTK, Ho, TenDem, Ten, Email
    3. HangThanhVien: MaHang, TenHang
    4. DonHang: MaDon, MaKH, TrangThai, HoanThanhLuc,
       PhiVanChuyen, GiaTriGiamGia
    5. ChiTietDonHang: MaDon, SoLuong, DonGiaMua

    CẦN XÁC NHẬN THÊM:
    - TrangThai có giá trị hoàn thành là N'HOAN_THANH' không?
    - HoanThanhLuc có đúng kiểu DATETIME/DATETIME2 không?
    - PhiVanChuyen và GiaTriGiamGia có kiểu dữ liệu phù hợp
      với phép tính tổng chi tiêu không?
*/

CREATE OR ALTER PROCEDURE dbo.usp_ThongKeChiTieuKhachHang
    @TuNgay DATETIME2 = NULL,
    @DenNgay DATETIME2 = NULL,
    @MucChiTieuToiThieu DECIMAL(18,0) = 0
AS
BEGIN
    SET NOCOUNT ON;

    WITH TienHangTheoDon AS (
        SELECT
            ct.MaDon,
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
    INNER JOIN dbo.TaiKhoan AS tk
        ON tk.MaTK = kh.MaKH
    INNER JOIN dbo.HangThanhVien AS htv
        ON htv.MaHang = kh.MaHang
    INNER JOIN dbo.DonHang AS dh
        ON dh.MaKH = kh.MaKH
    INNER JOIN TienHangTheoDon AS th
        ON th.MaDon = dh.MaDon
    WHERE dh.TrangThai = N'HOAN_THANH'
      AND (@TuNgay IS NULL OR dh.HoanThanhLuc >= @TuNgay)
      AND (@DenNgay IS NULL OR dh.HoanThanhLuc <= @DenNgay)
      AND (@TuNgay IS NULL OR @DenNgay IS NULL OR @TuNgay <= @DenNgay)
      AND (@MucChiTieuToiThieu IS NULL OR @MucChiTieuToiThieu >= 0)
    GROUP BY
        kh.MaKH,
        tk.Ho,
        tk.TenDem,
        tk.Ten,
        tk.Email,
        htv.TenHang
    HAVING
        @MucChiTieuToiThieu IS NULL
        OR SUM(th.TongGiaTriHang + dh.PhiVanChuyen - dh.GiaTriGiamGia) >= @MucChiTieuToiThieu
    ORDER BY
        TongChiTieu DESC,
        SoLuongDonHang DESC,
        kh.MaKH ASC;
END;
GO