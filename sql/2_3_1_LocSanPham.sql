-- CO2013 - BTL2 - Muc 2.3.1 - Thu tuc loc san pham.
-- Chay tren database demo SQL Server 2019; khong thay doi du lieu.
USE BTL2_Demo_Chuong1_SQLServer;
GO
-- TODO_CHUONG1: Doi chieu ten/cot/kieu du lieu, FK ghep, trang thai,
-- collation va quy tac danh muc cha-con khi co schema chinh thuc.
-- TODO_CHUONG2: Kiem thu lai sau khi tich hop trigger va nghiep vu kho.
-- Tham so NULL: khong loc theo tieu chi do. Chuoi rong: tu khoa bo qua;
-- cac bo loc chuoi con lai can gia tri dung (UI chuyen rong thanh NULL).
-- Gia loc la gia niem yet; ton loc la luong kha dung cua MOT phien ban.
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
      -- Mien gia va ton khong hop le: tra tap rong.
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
                         AND tk.SoLuongHienCo - tk.SoLuongDangGiu
                             >= @TonKhaDungToiThieu))
          )
      )
    ORDER BY sp.GiaNiemYet ASC, sp.MaSP ASC;
END;
GO
