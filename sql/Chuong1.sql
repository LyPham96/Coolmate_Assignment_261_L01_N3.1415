-- CO2013 - BTL2 - Chuong 1
-- Luoc do 26 bang theo mo ta trong BTL1, hien thuc tren Microsoft SQL Server.
-- Chay trong database trong (script db:init tao database Coolmate truoc khi chay file nay).

-- ============================================================
-- 1. TAI KHOAN & PHAN QUYEN
-- ============================================================
CREATE TABLE dbo.VaiTro (
    MaVaiTro    INT           NOT NULL PRIMARY KEY,
    TenVaiTro   NVARCHAR(50)  NOT NULL,
    MoTa        NVARCHAR(255) NULL
);
GO
CREATE TABLE dbo.QuyenHan (
    MaQuyen     INT           NOT NULL PRIMARY KEY,
    TenQuyen    NVARCHAR(50)  NOT NULL,
    MoTa        NVARCHAR(255) NULL
);
GO
CREATE TABLE dbo.CoQuyen (
    MaVaiTro    INT NOT NULL,
    MaQuyen     INT NOT NULL,
    CONSTRAINT PK_CoQuyen PRIMARY KEY (MaVaiTro, MaQuyen),
    CONSTRAINT FK_CoQuyen_VaiTro  FOREIGN KEY (MaVaiTro) REFERENCES dbo.VaiTro(MaVaiTro),
    CONSTRAINT FK_CoQuyen_Quyen  FOREIGN KEY (MaQuyen) REFERENCES dbo.QuyenHan(MaQuyen)
);
GO
CREATE TABLE dbo.TaiKhoan (
    MaTK        INT           NOT NULL PRIMARY KEY,
    TenDangNhap VARCHAR(50)   NOT NULL,
    MatKhau     VARCHAR(255)  NOT NULL,
    Email       VARCHAR(120)  NOT NULL,
    NgayTao     DATETIME2     NOT NULL CONSTRAINT DF_TaiKhoan_NgayTao DEFAULT SYSDATETIME(),
    TrangThai   VARCHAR(20)   NOT NULL CONSTRAINT DF_TaiKhoan_TrangThai DEFAULT 'OFFLINE',
    Ho          NVARCHAR(30)  NOT NULL,
    TenDem      NVARCHAR(50)  NULL,
    Ten         NVARCHAR(30)  NOT NULL,
    CONSTRAINT UQ_TaiKhoan_TenDangNhap UNIQUE (TenDangNhap),
    CONSTRAINT UQ_TaiKhoan_Email UNIQUE (Email),
    CONSTRAINT CK_TaiKhoan_TrangThai CHECK (TrangThai IN ('ONLINE', 'OFFLINE', 'BI_KHOA'))
);
GO
CREATE TABLE dbo.SoDienThoai (
    MaTK INT         NOT NULL,
    SDT  VARCHAR(15) NOT NULL,
    CONSTRAINT PK_SoDienThoai PRIMARY KEY (MaTK, SDT),
    CONSTRAINT FK_SoDienThoai_TaiKhoan FOREIGN KEY (MaTK) REFERENCES dbo.TaiKhoan(MaTK) ON DELETE CASCADE
);
GO
CREATE TABLE dbo.HangThanhVien (
    MaHang              INT           NOT NULL PRIMARY KEY,
    TenHang             NVARCHAR(50)  NOT NULL,
    MucChiTieuToiThieu  DECIMAL(18,0) NOT NULL,
    TyLeUuDai           DECIMAL(5,2)  NOT NULL,
    CONSTRAINT CK_HangThanhVien_Muc CHECK (MucChiTieuToiThieu >= 0),
    CONSTRAINT CK_HangThanhVien_TyLe CHECK (TyLeUuDai BETWEEN 0 AND 100)
);
GO
CREATE TABLE dbo.KhachHang (
    MaKH     INT           NOT NULL PRIMARY KEY,
    NgaySinh DATE          NULL,
    GioiTinh NVARCHAR(10)  NULL,
    MaHang   INT           NULL,
    CONSTRAINT FK_KhachHang_TaiKhoan FOREIGN KEY (MaKH) REFERENCES dbo.TaiKhoan(MaTK),
    CONSTRAINT FK_KhachHang_Hang FOREIGN KEY (MaHang) REFERENCES dbo.HangThanhVien(MaHang),
    CONSTRAINT CK_KhachHang_GioiTinh CHECK (GioiTinh IS NULL OR GioiTinh IN (N'NAM', N'NU', N'KHAC'))
);
GO
CREATE TABLE dbo.NhanVien (
    MaNV           INT          NOT NULL PRIMARY KEY,
    ChucVu         NVARCHAR(50) NOT NULL,
    NgayTuyenDung  DATE         NOT NULL,
    MaVaiTro       INT          NOT NULL,
    CONSTRAINT FK_NhanVien_TaiKhoan FOREIGN KEY (MaNV) REFERENCES dbo.TaiKhoan(MaTK),
    CONSTRAINT FK_NhanVien_VaiTro FOREIGN KEY (MaVaiTro) REFERENCES dbo.VaiTro(MaVaiTro)
);
GO
CREATE TABLE dbo.LichSuQuanLy (
    MaQL            INT           NOT NULL PRIMARY KEY,
    MaTK            INT           NOT NULL,
    MaNV            INT           NOT NULL,
    HanhDong        NVARCHAR(20)  NOT NULL,
    LyDo            NVARCHAR(255) NULL,
    ThoiGianTacDong DATETIME2     NOT NULL CONSTRAINT DF_LichSuQuanLy_ThoiGian DEFAULT SYSDATETIME(),
    CONSTRAINT FK_LichSuQuanLy_TaiKhoan FOREIGN KEY (MaTK) REFERENCES dbo.TaiKhoan(MaTK),
    CONSTRAINT FK_LichSuQuanLy_NhanVien FOREIGN KEY (MaNV) REFERENCES dbo.NhanVien(MaNV),
    CONSTRAINT CK_LichSuQuanLy_HanhDong CHECK (HanhDong IN (N'KHOA', N'MO_KHOA'))
);
GO
CREATE TABLE dbo.DiaChiGiaoHang (
    MaKH           INT           NOT NULL,
    MaDiaChi       INT           NOT NULL,
    TenNguoiNhan   NVARCHAR(80)  NOT NULL,
    SDT            VARCHAR(15)   NOT NULL,
    MacDinh        BIT           NOT NULL CONSTRAINT DF_DiaChi_MacDinh DEFAULT 0,
    DiaChiChiTiet  NVARCHAR(255) NOT NULL,
    CONSTRAINT PK_DiaChiGiaoHang PRIMARY KEY (MaKH, MaDiaChi),
    CONSTRAINT FK_DiaChiGiaoHang_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH)
);
GO
CREATE UNIQUE INDEX UX_DiaChi_MacDinh ON dbo.DiaChiGiaoHang(MaKH) WHERE MacDinh = 1;
GO
CREATE TABLE dbo.BienDongDiem (
    MaKH          INT           NOT NULL,
    STT           INT           NOT NULL,
    SoLuongDiem   INT           NOT NULL,
    LyDo          NVARCHAR(255) NULL,
    NgayPhatSinh  DATETIME2     NOT NULL CONSTRAINT DF_BienDongDiem_Ngay DEFAULT SYSDATETIME(),
    CONSTRAINT PK_BienDongDiem PRIMARY KEY (MaKH, STT),
    CONSTRAINT FK_BienDongDiem_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH)
);
GO

-- ============================================================
-- 2. DANH MUC & SAN PHAM
-- ============================================================
CREATE TABLE dbo.DanhMuc (
    MaDM     INT           NOT NULL PRIMARY KEY,
    TenDM    NVARCHAR(80)  NOT NULL,
    MoTa     NVARCHAR(255) NULL,
    MaDMCha  INT           NULL,
    CONSTRAINT FK_DanhMuc_DanhMucCha FOREIGN KEY (MaDMCha) REFERENCES dbo.DanhMuc(MaDM),
    CONSTRAINT CK_DanhMuc_KhongTuThan CHECK (MaDMCha IS NULL OR MaDMCha <> MaDM)
);
GO
CREATE TABLE dbo.SanPham (
    MaSP        INT           NOT NULL PRIMARY KEY,
    MaDM        INT           NOT NULL,
    TenSP       NVARCHAR(120) NOT NULL,
    MoTa        NVARCHAR(500) NULL,
    ChatLieu    NVARCHAR(120) NULL,
    GiaNiemYet  DECIMAL(18,0) NOT NULL,
    NgayTao     DATE          NOT NULL CONSTRAINT DF_SanPham_NgayTao DEFAULT CAST(GETDATE() AS DATE),
    TrangThai   NVARCHAR(20)  NOT NULL CONSTRAINT DF_SanPham_TrangThai DEFAULT N'DANG_BAN',
    CONSTRAINT FK_SanPham_DanhMuc FOREIGN KEY (MaDM) REFERENCES dbo.DanhMuc(MaDM),
    CONSTRAINT CK_SanPham_Gia CHECK (GiaNiemYet > 0),
    CONSTRAINT CK_SanPham_TrangThai CHECK (TrangThai IN (N'DANG_BAN', N'NGUNG_BAN'))
);
GO
CREATE TABLE dbo.PhienBanSanPham (
    MaSP      INT           NOT NULL,
    STT       INT           NOT NULL,
    SKU       NVARCHAR(50)  NOT NULL,
    KichCo    NVARCHAR(10)  NOT NULL,
    MauSac    NVARCHAR(40)  NOT NULL,
    GiaBan    DECIMAL(18,0) NOT NULL,
    TrangThai NVARCHAR(20)  NOT NULL CONSTRAINT DF_PhienBan_TrangThai DEFAULT N'DANG_BAN',
    CONSTRAINT PK_PhienBanSanPham PRIMARY KEY (MaSP, STT),
    CONSTRAINT UQ_PhienBanSanPham_SKU UNIQUE (SKU),
    CONSTRAINT FK_PhienBanSanPham_SanPham FOREIGN KEY (MaSP) REFERENCES dbo.SanPham(MaSP),
    CONSTRAINT CK_PhienBan_Gia CHECK (GiaBan > 0),
    CONSTRAINT CK_PhienBan_TrangThai CHECK (TrangThai IN (N'DANG_BAN', N'NGUNG_BAN'))
);
GO
CREATE TABLE dbo.TonKho (
    MaTon             INT       NOT NULL PRIMARY KEY,
    MaSP              INT       NOT NULL,
    STTPB             INT       NOT NULL,
    SoLuongHienCo     INT       NOT NULL CONSTRAINT DF_TonKho_HienCo DEFAULT 0,
    SoLuongDangGiu    INT       NOT NULL CONSTRAINT DF_TonKho_DangGiu DEFAULT 0,
    NguongCanhBao     INT       NOT NULL CONSTRAINT DF_TonKho_Nguong DEFAULT 5,
    ThoiDiemCapNhat   DATETIME2 NOT NULL CONSTRAINT DF_TonKho_ThoiDiem DEFAULT SYSDATETIME(),
    CONSTRAINT UQ_TonKho_PhienBan UNIQUE (MaSP, STTPB),
    CONSTRAINT FK_TonKho_PhienBan FOREIGN KEY (MaSP, STTPB) REFERENCES dbo.PhienBanSanPham(MaSP, STT),
    CONSTRAINT CK_TonKho_SoLuong CHECK (SoLuongHienCo >= 0 AND SoLuongDangGiu >= 0 AND SoLuongDangGiu <= SoLuongHienCo)
);
GO
CREATE TABLE dbo.HinhAnhSanPham (
    MaHinh   INT           NOT NULL PRIMARY KEY,
    MaSP     INT           NOT NULL,
    DuongDan NVARCHAR(255) NOT NULL,
    ThuTu    INT           NOT NULL,
    CONSTRAINT FK_HinhAnhSanPham_SanPham FOREIGN KEY (MaSP) REFERENCES dbo.SanPham(MaSP)
);
GO
CREATE TABLE dbo.YeuThich (
    MaKH   INT       NOT NULL,
    MaSP   INT       NOT NULL,
    NgayLuu DATETIME2 NOT NULL CONSTRAINT DF_YeuThich_Ngay DEFAULT SYSDATETIME(),
    CONSTRAINT PK_YeuThich PRIMARY KEY (MaKH, MaSP),
    CONSTRAINT FK_YeuThich_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH),
    CONSTRAINT FK_YeuThich_SanPham FOREIGN KEY (MaSP) REFERENCES dbo.SanPham(MaSP)
);
GO

-- ============================================================
-- 3. GIO HANG
-- ============================================================
CREATE TABLE dbo.GioHang (
    MaGio             INT       NOT NULL PRIMARY KEY,
    MaKH              INT       NOT NULL,
    NgayTao           DATETIME2 NOT NULL CONSTRAINT DF_GioHang_NgayTao DEFAULT SYSDATETIME(),
    ThoiDiemCapNhat   DATETIME2 NOT NULL CONSTRAINT DF_GioHang_CapNhat DEFAULT SYSDATETIME(),
    CONSTRAINT UQ_GioHang_MaKH UNIQUE (MaKH),
    CONSTRAINT FK_GioHang_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH)
);
GO
CREATE TABLE dbo.ChiTietGioHang (
    MaGio      INT NOT NULL,
    STT        INT NOT NULL,
    MaSP       INT NOT NULL,
    STTPB      INT NOT NULL,
    SoLuongMua INT NOT NULL,
    CONSTRAINT PK_ChiTietGioHang PRIMARY KEY (MaGio, STT),
    CONSTRAINT FK_ChiTietGioHang_GioHang FOREIGN KEY (MaGio) REFERENCES dbo.GioHang(MaGio),
    CONSTRAINT FK_ChiTietGioHang_PhienBan FOREIGN KEY (MaSP, STTPB) REFERENCES dbo.PhienBanSanPham(MaSP, STT),
    CONSTRAINT CK_ChiTietGioHang_SoLuong CHECK (SoLuongMua > 0)
);
GO

-- ============================================================
-- 4. DON HANG & THANH TOAN
-- ============================================================
CREATE TABLE dbo.MaGiamGia (
    MaGG          INT           NOT NULL PRIMARY KEY,
    Ten           NVARCHAR(80)  NOT NULL,
    Loai          NVARCHAR(20)  NOT NULL,
    GiaTri        DECIMAL(18,0) NOT NULL,
    DonToiThieu   DECIMAL(18,0) NOT NULL CONSTRAINT DF_MaGiamGia_DonToiThieu DEFAULT 0,
    GiamToiDa     DECIMAL(18,0) NOT NULL,
    BatDau        DATETIME2     NOT NULL,
    KetThuc       DATETIME2     NOT NULL,
    LuotToiDa     INT           NOT NULL,
    SoLuotDaDung  INT           NOT NULL CONSTRAINT DF_MaGiamGia_DaDung DEFAULT 0,
    ChiThanhVien  BIT           NOT NULL CONSTRAINT DF_MaGiamGia_ChiThanhVien DEFAULT 0,
    CONSTRAINT CK_MaGiamGia_Loai CHECK (Loai IN (N'PHAN_TRAM', N'SO_TIEN')),
    CONSTRAINT CK_MaGiamGia_GiaTri CHECK (GiaTri > 0),
    CONSTRAINT CK_MaGiamGia_ChiTieu CHECK (DonToiThieu >= 0 AND GiamToiDa >= 0),
    CONSTRAINT CK_MaGiamGia_ThoiGian CHECK (KetThuc > BatDau),
    CONSTRAINT CK_MaGiamGia_Luot CHECK (LuotToiDa > 0 AND SoLuotDaDung >= 0 AND SoLuotDaDung <= LuotToiDa)
);
GO
CREATE TABLE dbo.LuuMa (
    MaKH   INT       NOT NULL,
    MaGG   INT       NOT NULL,
    NgayLuu DATETIME2 NOT NULL CONSTRAINT DF_LuuMa_Ngay DEFAULT SYSDATETIME(),
    CONSTRAINT PK_LuuMa PRIMARY KEY (MaKH, MaGG),
    CONSTRAINT FK_LuuMa_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH),
    CONSTRAINT FK_LuuMa_MaGiamGia FOREIGN KEY (MaGG) REFERENCES dbo.MaGiamGia(MaGG)
);
GO
CREATE TABLE dbo.DonHang (
    MaDon            INT           NOT NULL PRIMARY KEY,
    NgayDat          DATETIME2     NOT NULL CONSTRAINT DF_DonHang_NgayDat DEFAULT SYSDATETIME(),
    PhiVanChuyen     DECIMAL(18,0) NOT NULL CONSTRAINT DF_DonHang_Phi DEFAULT 0,
    GiaTriGiamGia    DECIMAL(18,0) NOT NULL CONSTRAINT DF_DonHang_GiamGia DEFAULT 0,
    TongGiaTriHang   DECIMAL(18,0) NOT NULL CONSTRAINT DF_DonHang_TongHang DEFAULT 0,
    SoTienThanhToan  DECIMAL(18,0) NOT NULL CONSTRAINT DF_DonHang_ThanhToan DEFAULT 0,
    TenNguoiNhan     NVARCHAR(80)  NOT NULL,
    SDTNguoiNhan     VARCHAR(15)   NOT NULL,
    DiaChiGiao       NVARCHAR(255) NOT NULL,
    TrangThai        NVARCHAR(20)  NOT NULL CONSTRAINT DF_DonHang_TrangThai DEFAULT N'CHO_XAC_NHAN',
    HoanThanhLuc     DATETIME2     NULL,
    MaKH             INT           NULL,
    MaGG             INT           NULL,
    MaNV             INT           NULL,
    CONSTRAINT FK_DonHang_KhachHang FOREIGN KEY (MaKH) REFERENCES dbo.KhachHang(MaKH),
    CONSTRAINT FK_DonHang_MaGiamGia FOREIGN KEY (MaGG) REFERENCES dbo.MaGiamGia(MaGG),
    CONSTRAINT FK_DonHang_NhanVien FOREIGN KEY (MaNV) REFERENCES dbo.NhanVien(MaNV),
    CONSTRAINT CK_DonHang_TrangThai CHECK (TrangThai IN (N'CHO_XAC_NHAN', N'DANG_CHUAN_BI', N'DANG_GIAO', N'HOAN_THANH', N'DA_HUY')),
    CONSTRAINT CK_DonHang_Tien CHECK (PhiVanChuyen >= 0 AND GiaTriGiamGia >= 0)
);
GO
CREATE TABLE dbo.ChiTietDonHang (
    MaDon      INT           NOT NULL,
    STT        INT           NOT NULL,
    MaSP       INT           NOT NULL,
    STTPB      INT           NOT NULL,
    SoLuong    INT           NOT NULL,
    DonGiaMua  DECIMAL(18,0) NOT NULL,
    CONSTRAINT PK_ChiTietDonHang PRIMARY KEY (MaDon, STT),
    CONSTRAINT FK_ChiTietDonHang_DonHang FOREIGN KEY (MaDon) REFERENCES dbo.DonHang(MaDon),
    CONSTRAINT FK_ChiTietDonHang_PhienBan FOREIGN KEY (MaSP, STTPB) REFERENCES dbo.PhienBanSanPham(MaSP, STT),
    CONSTRAINT CK_ChiTietDonHang_SoLuong CHECK (SoLuong > 0 AND DonGiaMua > 0)
);
GO
CREATE TABLE dbo.ThanhToan (
    MaTT        INT           NOT NULL PRIMARY KEY,
    MaDon       INT           NOT NULL,
    PhuongThuc  NVARCHAR(20)  NOT NULL,
    SoTien      DECIMAL(18,0) NOT NULL,
    ThoiDiem    DATETIME2     NOT NULL CONSTRAINT DF_ThanhToan_ThoiDiem DEFAULT SYSDATETIME(),
    TrangThai   NVARCHAR(20)  NOT NULL CONSTRAINT DF_ThanhToan_TrangThai DEFAULT N'CHO_XU_LY',
    MaThamChieu NVARCHAR(50)  NULL,
    XacNhanLuc  DATETIME2     NULL,
    CONSTRAINT FK_ThanhToan_DonHang FOREIGN KEY (MaDon) REFERENCES dbo.DonHang(MaDon),
    CONSTRAINT CK_ThanhToan_PhuongThuc CHECK (PhuongThuc IN (N'COD', N'CHUYEN_KHOAN', N'VI_DIEN_TU')),
    CONSTRAINT CK_ThanhToan_TrangThai CHECK (TrangThai IN (N'CHO_XU_LY', N'THANH_CONG', N'THAT_BAI')),
    CONSTRAINT CK_ThanhToan_SoTien CHECK (SoTien >= 0)
);
GO
CREATE UNIQUE INDEX UX_ThanhToan_ThanhCong ON dbo.ThanhToan(MaDon) WHERE TrangThai = N'THANH_CONG';
GO
CREATE TABLE dbo.DanhGia (
    MaDG       INT           NOT NULL PRIMARY KEY,
    MaDon      INT           NOT NULL,
    STT        INT           NOT NULL,
    TenHienThi NVARCHAR(80)  NOT NULL,
    SoSao      TINYINT       NOT NULL,
    NoiDung    NVARCHAR(500) NULL,
    Ngay       DATETIME2     NOT NULL CONSTRAINT DF_DanhGia_Ngay DEFAULT SYSDATETIME(),
    TrangThai  NVARCHAR(20)  NOT NULL CONSTRAINT DF_DanhGia_TrangThai DEFAULT N'HIEN_THI',
    CONSTRAINT UQ_DanhGia_DongHang UNIQUE (MaDon, STT),
    CONSTRAINT FK_DanhGia_ChiTietDonHang FOREIGN KEY (MaDon, STT) REFERENCES dbo.ChiTietDonHang(MaDon, STT),
    CONSTRAINT CK_DanhGia_SoSao CHECK (SoSao BETWEEN 1 AND 5),
    CONSTRAINT CK_DanhGia_TrangThai CHECK (TrangThai IN (N'HIEN_THI', N'AN'))
);
GO
CREATE TABLE dbo.YeuCauDoiTra (
    MaYC          INT           NOT NULL PRIMARY KEY,
    MaDon         INT           NOT NULL,
    STT           INT           NOT NULL,
    NgayTao       DATETIME2     NOT NULL CONSTRAINT DF_YeuCau_ThoiDiem DEFAULT SYSDATETIME(),
    LoaiYeuCau    NVARCHAR(20)  NOT NULL,
    LyDo          NVARCHAR(255) NULL,
    SoLuong       INT           NOT NULL,
    SoTien        DECIMAL(18,0) NOT NULL CONSTRAINT DF_YeuCau_SoTien DEFAULT 0,
    TrangThaiXuLy NVARCHAR(20)  NOT NULL CONSTRAINT DF_YeuCau_TrangThai DEFAULT N'CHO_XU_LY',
    MaNV          INT           NULL,
    KetQua        NVARCHAR(20)  NULL,
    GhiChuXuLy    NVARCHAR(255) NULL,
    CONSTRAINT FK_YeuCau_ChiTietDonHang FOREIGN KEY (MaDon, STT) REFERENCES dbo.ChiTietDonHang(MaDon, STT),
    CONSTRAINT FK_YeuCau_NhanVien FOREIGN KEY (MaNV) REFERENCES dbo.NhanVien(MaNV),
    CONSTRAINT CK_YeuCau_Loai CHECK (LoaiYeuCau IN (N'DOI_SIZE', N'DOI_MAU', N'DOI_SAN_PHAM', N'HOAN_TIEN')),
    CONSTRAINT CK_YeuCau_SoLuong CHECK (SoLuong > 0),
    CONSTRAINT CK_YeuCau_TrangThai CHECK (TrangThaiXuLy IN (N'CHO_XU_LY', N'DA_DUYET', N'TU_CHOI', N'HOAN_TAT')),
    CONSTRAINT CK_YeuCau_SoTien CHECK (SoTien >= 0)
);
GO

-- ============================================================
-- 5. VIEW TINH THUOC TINH DAN XUAT
-- ============================================================
CREATE VIEW dbo.v_DongHang AS
SELECT ct.MaDon, ct.STT, ct.MaSP, ct.STTPB,
       sp.TenSP, pb.SKU, pb.KichCo, pb.MauSac,
       ct.SoLuong, ct.DonGiaMua,
       CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua AS ThanhTien
FROM dbo.ChiTietDonHang AS ct
INNER JOIN dbo.SanPham AS sp ON sp.MaSP = ct.MaSP
INNER JOIN dbo.PhienBanSanPham AS pb ON pb.MaSP = ct.MaSP AND pb.STT = ct.STTPB;
GO
CREATE VIEW dbo.v_DonHang AS
SELECT dh.MaDon, dh.NgayDat, dh.PhiVanChuyen, dh.GiaTriGiamGia,
       ISNULL(t.TongHang, 0) AS TongGiaTriHang,
       ISNULL(t.TongHang, 0) + dh.PhiVanChuyen - dh.GiaTriGiamGia AS SoTienThanhToan,
       dh.TenNguoiNhan, dh.SDTNguoiNhan, dh.DiaChiGiao, dh.TrangThai,
       dh.HoanThanhLuc, dh.MaKH, dh.MaGG, dh.MaNV
FROM dbo.DonHang AS dh
OUTER APPLY (
    SELECT SUM(CONVERT(DECIMAL(18,0), SoLuong) * DonGiaMua) AS TongHang
    FROM dbo.ChiTietDonHang WHERE MaDon = dh.MaDon
) AS t;
GO
CREATE VIEW dbo.v_SanPham AS
SELECT sp.MaSP, sp.MaDM, dm.TenDM, sp.TenSP, sp.MoTa, sp.ChatLieu,
       sp.GiaNiemYet, sp.NgayTao, sp.TrangThai,
       ISNULL(r.DiemDanhGiaTB, 0) AS DiemDanhGiaTB,
       ISNULL(r.SoDanhGia, 0) AS SoDanhGia,
       ISNULL(b.SoLuongDaBan, 0) AS SoLuongDaBan
FROM dbo.SanPham AS sp
INNER JOIN dbo.DanhMuc AS dm ON dm.MaDM = sp.MaDM
LEFT JOIN (
    SELECT ct.MaSP, AVG(CONVERT(DECIMAL(4,2), dg.SoSao)) AS DiemDanhGiaTB, COUNT(*) AS SoDanhGia
    FROM dbo.DanhGia AS dg
    INNER JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = dg.MaDon AND ct.STT = dg.STT
    WHERE dg.TrangThai = N'HIEN_THI'
    GROUP BY ct.MaSP
) AS r ON r.MaSP = sp.MaSP
LEFT JOIN (
    SELECT ct.MaSP, SUM(ct.SoLuong) AS SoLuongDaBan
    FROM dbo.ChiTietDonHang AS ct
    INNER JOIN dbo.DonHang AS dh ON dh.MaDon = ct.MaDon
    WHERE dh.TrangThai = N'HOAN_THANH'
    GROUP BY ct.MaSP
) AS b ON b.MaSP = sp.MaSP;
GO
CREATE VIEW dbo.v_KhachHang AS
SELECT kh.MaKH,
       ISNULL(t.TongChiTieu, 0) AS TongChiTieu,
       ISNULL(d.SoDiemHienCo, 0) AS SoDiemHienCo
FROM dbo.KhachHang AS kh
OUTER APPLY (
    SELECT SUM(x.TienDon) AS TongChiTieu
    FROM (
        SELECT dh.MaDon,
               SUM(CONVERT(DECIMAL(18,0), ct.SoLuong) * ct.DonGiaMua)
               + dh.PhiVanChuyen - dh.GiaTriGiamGia AS TienDon
        FROM dbo.DonHang AS dh
        INNER JOIN dbo.ChiTietDonHang AS ct ON ct.MaDon = dh.MaDon
        WHERE dh.MaKH = kh.MaKH AND dh.TrangThai = N'HOAN_THANH'
        GROUP BY dh.MaDon, dh.PhiVanChuyen, dh.GiaTriGiamGia
    ) AS x
) AS t
OUTER APPLY (
    SELECT SUM(SoLuongDiem) AS SoDiemHienCo
    FROM dbo.BienDongDiem WHERE MaKH = kh.MaKH
) AS d;
GO
