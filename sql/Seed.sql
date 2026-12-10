-- CO2013 - BTL2 - Du lieu mau toi thieu
-- Mat khau: khach01..khach05 = 123456, admin/nvbh/nvkho/nvcskh/nv2 = admin123
-- Hash: scrypt(salt = "<username>-coolmate", keylen = 64)

SET NOCOUNT ON;

INSERT INTO dbo.VaiTro (MaVaiTro, TenVaiTro, MoTa) VALUES
(1, N'QUAN_TRI', N'Quản trị viên toàn hệ thống'),
(2, N'BAN_HANG', N'Nhân viên bán hàng và xử lý đơn'),
(3, N'KHO', N'Nhân viên quản lý hàng hóa'),
(4, N'CSKH', N'Nhân viên chăm sóc khách hàng');

INSERT INTO dbo.QuyenHan (MaQuyen, TenQuyen, MoTa) VALUES
(1, N'QUAN_LY_SAN_PHAM', N'Thêm, sửa, xóa sản phẩm và tồn kho'),
(2, N'QUAN_LY_DON_HANG', N'Xác nhận và cập nhật trạng thái đơn'),
(3, N'QUAN_LY_DANH_MUC', N'Quản lý cây danh mục'),
(4, N'QUAN_LY_KHUYEN_MAI', N'Quản lý mã giảm giá và hạng thành viên'),
(5, N'QUAN_LY_TAI_KHOAN', N'Khóa, mở khóa tài khoản'),
(6, N'XU_LY_DOI_TRA', N'Duyệt đánh giá và yêu cầu đổi trả'),
(7, N'XEM_BAO_CAO', N'Xem báo cáo doanh thu và thống kê');

INSERT INTO dbo.CoQuyen (MaVaiTro, MaQuyen) VALUES
(1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(1,7),
(2,2),(2,7),
(3,1),(3,3),
(4,6),(4,7);

INSERT INTO dbo.HangThanhVien (MaHang, TenHang, MucChiTieuToiThieu, TyLeUuDai) VALUES
(1, N'Đồng', 0, 0),
(2, N'Bạc', 500000, 3),
(3, N'Vàng', 2000000, 5),
(4, N'Kim Cương', 5000000, 10);

INSERT INTO dbo.TaiKhoan (MaTK, TenDangNhap, MatKhau, Email, NgayTao, TrangThai, Ho, TenDem, Ten) VALUES
(1, 'khach01', 'scrypt$6b6861636830312d636f6f6c6d617465$767f0ee35adb5eb8e03c5721485862f4cda883ac226f380dafecd2df49c417a008301fb589bf4e8d71c699ed9114b0427c2e59b5f141e0ba8f9b07c135dd387f', 'an.nguyen@example.com', '2026-01-10T08:00:00', 'OFFLINE', N'Nguyễn', N'Văn', N'An'),
(2, 'khach02', 'scrypt$6b6861636830322d636f6f6c6d617465$00cc874f844f6002f7a875020d288609d3da7a837ed15acf13536d6b60d64e2126c0f17caa5e493696de45ec6cac7183a80db7222b8edbee42c337aa71925204', 'binh.tran@example.com', '2026-02-12T08:00:00', 'OFFLINE', N'Trần', N'Thị', N'Bình'),
(3, 'khach03', 'scrypt$6b6861636830332d636f6f6c6d617465$1f98dcc51ee6a1c93a7b544984a7a339e286ba6504f65da9e4c9cef096f043ab508f846a3f8984d887c00528829e07ad829ecfca1c5ef0fc6850aae85fcf3bc3', 'cuong.le@example.com', '2026-03-05T08:00:00', 'OFFLINE', N'Lê', N'Minh', N'Cường'),
(4, 'khach04', 'scrypt$6b6861636830342d636f6f6c6d617465$992579c8aeece9ac7d0f438defaaf3a2bae17e3dd6a0d1eec74c640d1329771d047f12ca689da514502203ccc9167bfda15c0203581201c2b27711851ae805c7', 'dung.pham@example.com', '2026-03-20T08:00:00', 'OFFLINE', N'Phạm', N'Thu', N'Dung'),
(5, 'khach05', 'scrypt$6b6861636830352d636f6f6c6d617465$7eab0196bf36ab03de4041e85d606c99a41eb107cd07cd0e27165b698dfc6ee404f8cd6800fbe21101f772623394b467448b47a5d2c08ca9d596a327f16f4233', 'huy.hoang@example.com', '2026-04-01T08:00:00', 'BI_KHOA', N'Hoàng', N'Gia', N'Huy'),
(6, 'admin', 'scrypt$61646d696e2d636f6f6c6d617465$6c8462768ff8ac20cb131030b03c65e94959c69d40c27f07aee7093a40df73505eab322e4cacc59c6b6e0aaa12718a9d935ac16f09402d1700a74ffc893ee683', 'admin@coolmate.local', '2025-01-10T08:00:00', 'OFFLINE', N'Quản', N'Trị', N'Viên'),
(7, 'nvbh', 'scrypt$6e7662682d636f6f6c6d617465$8b042ca1748b4490e8692627926237736a130af82f20fe21347d875db2454e095ba0f7620bff5489ff57494e93eeb2e88cf827e295067e7b11744550496ff252', 'mai.nguyen@coolmate.local', '2025-02-01T08:00:00', 'OFFLINE', N'Nguyễn', N'Thị', N'Mai'),
(8, 'nvkho', 'scrypt$6e766b686f2d636f6f6c6d617465$ce02a08e2e2ca6ff696ef9c7aa858e77033b3b9901dea7b4ce608e6c5fe51f0789e33bc061943818c65a2fdd19b2ba2b7565ff6baf45c776fd18f21630e36783', 'khoa.tran@coolmate.local', '2025-03-15T08:00:00', 'OFFLINE', N'Trần', N'Quốc', N'Khoa'),
(9, 'nvcskh', 'scrypt$6e7663736b682d636f6f6c6d617465$bd06c02422a7592139f7733cba354c0662cc2f6bb2d60aeebe5f91653cdfbadb740b8b47de594bc3c3bd3121fbf2c147f5b61cf9245c2bbce4d7cd1cb3d5635d', 'ha.le@coolmate.local', '2025-04-20T08:00:00', 'OFFLINE', N'Lê', N'Thu', N'Hà'),
(10, 'nv2', 'scrypt$6e76322d636f6f6c6d617465$7ce6aed94f3081d91bac3f433e45a753f92fe98a33ae424069164f2987c6ef356ebaef9694842003859b5ce7e5ea3575f2c46336a2050d06d4ac55f43e10c180', 'tuan.pham@coolmate.local', '2025-06-01T08:00:00', 'OFFLINE', N'Phạm', N'Minh', N'Tuấn');

INSERT INTO dbo.SoDienThoai (MaTK, SDT) VALUES
(1, '0901000001'), (2, '0901000002'), (3, '0901000003'),
(4, '0901000004'), (5, '0901000005'), (6, '0909000006'), (7, '0909000007');

INSERT INTO dbo.KhachHang (MaKH, NgaySinh, GioiTinh, MaHang) VALUES
(1, '1998-05-12', N'NAM', 2),
(2, '1995-09-23', N'NU', 1),
(3, '2000-01-08', N'NAM', 1),
(4, '1997-11-30', N'NU', 2),
(5, '1999-07-17', N'NAM', 1);

INSERT INTO dbo.NhanVien (MaNV, ChucVu, NgayTuyenDung, MaVaiTro) VALUES
(6, N'Quản trị hệ thống', '2025-01-10', 1),
(7, N'Nhân viên bán hàng', '2025-02-01', 2),
(8, N'Nhân viên kho', '2025-03-15', 3),
(9, N'Nhân viên CSKH', '2025-04-20', 4),
(10, N'Nhân viên bán hàng', '2025-06-01', 2);

INSERT INTO dbo.DiaChiGiaoHang (MaKH, MaDiaChi, TenNguoiNhan, SDT, MacDinh, DiaChiChiTiet) VALUES
(1, 1, N'Nguyễn Văn An', '0901000001', 1, N'12 Nguyễn Trãi, Phường Bến Thành, Quận 1, TP.HCM'),
(1, 2, N'Nguyễn Văn An', '0901000001', 0, N'45 Lê Lợi, Phường 4, Quận 3, TP.HCM'),
(2, 1, N'Trần Thị Bình', '0901000002', 1, N'88 Cách Mạng Tháng 8, Phường 6, Quận 3, TP.HCM'),
(3, 1, N'Lê Minh Cường', '0901000003', 1, N'21 Phan Xích Long, Phường 2, Quận Phú Nhuận, TP.HCM'),
(4, 1, N'Phạm Thu Dung', '0901000004', 1, N'102 Võ Văn Ngân, Phường Bình Thọ, TP. Thủ Đức, TP.HCM'),
(5, 1, N'Hoàng Gia Huy', '0901000005', 1, N'9 Nguyễn Văn Cừ, Phường 4, Quận 5, TP.HCM');

INSERT INTO dbo.BienDongDiem (MaKH, STT, SoLuongDiem, LyDo, NgayPhatSinh) VALUES
(1, 1, 61, N'Hoàn thành đơn 1', '2026-10-15T18:00:00'),
(1, 2, -10, N'Đổi quà CoolCash', '2026-10-20T09:00:00'),
(2, 1, 46, N'Hoàn thành đơn 9', '2026-10-05T18:00:00'),
(3, 1, 20, N'Điểm chào mừng', '2026-03-05T09:00:00'),
(3, 2, -20, N'Đổi quà CoolCash', '2026-04-01T09:00:00'),
(4, 1, 50, N'Hoàn thành đơn 5', '2026-09-20T18:00:00'),
(5, 1, 10, N'Điểm chào mừng', '2026-04-01T09:00:00');

INSERT INTO dbo.LichSuQuanLy (MaQL, MaTK, MaNV, HanhDong, LyDo, ThoiGianTacDong) VALUES
(1, 5, 6, N'KHOA', N'Vi phạm chính sách đổi trả', '2026-04-10T09:00:00'),
(2, 5, 6, N'MO_KHOA', N'Khách đã giải trình', '2026-04-11T09:00:00'),
(3, 5, 6, N'KHOA', N'Tái vi phạm', '2026-04-12T09:00:00'),
(4, 3, 6, N'KHOA', N'Đăng nhập bất thường', '2026-04-15T09:00:00'),
(5, 3, 6, N'MO_KHOA', N'Đã xác minh thiết bị', '2026-04-15T10:00:00');

INSERT INTO dbo.DanhMuc (MaDM, TenDM, MoTa, MaDMCha) VALUES
(1, N'Áo thun', N'Áo thun nam basic và thể thao', NULL),
(2, N'Áo polo', N'Áo polo nam chất liệu Coolmax', NULL),
(3, N'Áo khoác', N'Áo khoác gió và bomber', NULL),
(4, N'Hoodie', N'Áo hoodie nỉ bông', NULL),
(5, N'Áo thun thể thao', N'Nhóm con của Áo thun', 1);

INSERT INTO dbo.SanPham (MaSP, MaDM, TenSP, MoTa, ChatLieu, GiaNiemYet, NgayTao, TrangThai) VALUES
(1, 1, N'Áo thun nam Cotton Compact', N'Áo thun cổ tròn dệt kim, thấm hút mồ hôi, giữ form sau nhiều lần giặt. Phiên bản Premium chống nhăn.', N'Cotton Compact', 199000, '2026-01-05', N'DANG_BAN'),
(2, 2, N'Áo polo nam Coolmax', N'Áo polo cổ bẻ, chất liệu Coolmax thoáng khí, phù hợp đi làm và dạo phố.', N'Coolmax', 299000, '2026-01-12', N'DANG_BAN'),
(3, 3, N'Áo khoác bomber nam', N'Áo khoác bomber chống nước nhẹ, bo tay và bo lai, form regular fit.', N'Polyester', 499000, '2026-02-02', N'DANG_BAN'),
(4, 4, N'Áo hoodie nam nỉ bông', N'Áo hoodie nỉ bông dày dặn, mũ trùm và túi kangaroo, mặc mùa lạnh.', N'Nỉ bông', 399000, '2026-02-20', N'DANG_BAN'),
(5, 5, N'Áo thun thể thao Promax', N'Áo thun thể thao Quick-Dry, khử mùi, co giãn bốn chiều cho buổi tập.', N'Quick-Dry', 249000, '2026-03-01', N'DANG_BAN');

INSERT INTO dbo.PhienBanSanPham (MaSP, STT, SKU, KichCo, MauSac, GiaBan, TrangThai) VALUES
(1, 1, N'SP1-M-DEN', N'M', N'Đen', 180000, N'DANG_BAN'),
(1, 2, N'SP1-L-TRANG', N'L', N'Trắng', 180000, N'DANG_BAN'),
(2, 1, N'SP2-M-XANH', N'M', N'Xanh Navy', 240000, N'DANG_BAN'),
(3, 1, N'SP3-L-DEN', N'L', N'Đen', 449000, N'DANG_BAN'),
(4, 1, N'SP4-M-XAM', N'M', N'Xám', 359000, N'DANG_BAN'),
(5, 1, N'SP5-L-DEN', N'L', N'Đen', 229000, N'DANG_BAN');

INSERT INTO dbo.TonKho (MaTon, MaSP, STTPB, SoLuongHienCo, SoLuongDangGiu, NguongCanhBao, ThoiDiemCapNhat) VALUES
(1, 1, 1, 10, 0, 3, '2026-10-16T08:00:00'),
(2, 1, 2, 4, 1, 3, '2026-10-16T08:00:00'),
(3, 2, 1, 8, 0, 3, '2026-10-16T08:00:00'),
(4, 3, 1, 8, 1, 3, '2026-10-16T08:00:00'),
(5, 4, 1, 7, 1, 3, '2026-10-16T08:00:00'),
(6, 5, 1, 8, 0, 3, '2026-10-16T08:00:00');

INSERT INTO dbo.HinhAnhSanPham (MaHinh, MaSP, DuongDan, ThuTu) VALUES
(1, 1, N'/products/white-tee.jpg', 1),
(2, 1, N'/products/black-tee.jpg', 2),
(3, 2, N'/products/polo.jpg', 1),
(4, 2, N'/products/black-tee.jpg', 2),
(5, 3, N'/products/jacket.jpg', 1),
(6, 3, N'/products/lifestyle.jpg', 2),
(7, 4, N'/products/hoodie.jpg', 1),
(8, 4, N'/products/lifestyle.jpg', 2),
(9, 5, N'/products/model-tee.jpg', 1),
(10, 5, N'/products/white-tee.jpg', 2);

INSERT INTO dbo.YeuThich (MaKH, MaSP, NgayLuu) VALUES
(1, 1, '2026-09-01T09:00:00'),
(1, 3, '2026-09-02T09:00:00'),
(2, 2, '2026-09-03T09:00:00'),
(3, 4, '2026-09-04T09:00:00'),
(4, 1, '2026-09-05T09:00:00'),
(5, 5, '2026-09-06T09:00:00');

INSERT INTO dbo.GioHang (MaGio, MaKH, NgayTao, ThoiDiemCapNhat) VALUES
(1, 1, '2026-09-01T09:00:00', '2026-10-01T09:00:00'),
(2, 2, '2026-09-02T09:00:00', '2026-10-02T09:00:00'),
(3, 3, '2026-09-03T09:00:00', '2026-10-03T09:00:00'),
(4, 4, '2026-09-04T09:00:00', '2026-10-04T09:00:00'),
(5, 5, '2026-09-05T09:00:00', '2026-10-05T09:00:00');

INSERT INTO dbo.ChiTietGioHang (MaGio, STT, MaSP, STTPB, SoLuongMua) VALUES
(1, 1, 3, 1, 1),
(2, 1, 4, 1, 1),
(3, 1, 1, 1, 1),
(4, 1, 5, 1, 1),
(5, 1, 2, 1, 1);

INSERT INTO dbo.MaGiamGia (MaGG, Ten, Loai, GiaTri, DonToiThieu, GiamToiDa, BatDau, KetThuc, LuotToiDa, SoLuotDaDung, ChiThanhVien) VALUES
(1, N'WELCOME10', N'PHAN_TRAM', 10, 100000, 50000, '2026-01-01T00:00:00', '2026-12-31T23:59:59', 100, 0, 0),
(2, N'FREESHIP20', N'SO_TIEN', 20000, 200000, 20000, '2026-01-01T00:00:00', '2026-12-31T23:59:59', 50, 0, 0),
(3, N'COOLCLUB15', N'PHAN_TRAM', 15, 300000, 100000, '2026-01-01T00:00:00', '2026-12-31T23:59:59', 20, 1, 1),
(4, N'GIAM10K', N'SO_TIEN', 10000, 500000, 10000, '2026-09-01T00:00:00', '2026-12-31T23:59:59', 30, 1, 0),
(5, N'MEMBER10', N'PHAN_TRAM', 10, 200000, 50000, '2026-01-01T00:00:00', '2026-12-31T23:59:59', 20, 0, 1);

INSERT INTO dbo.LuuMa (MaKH, MaGG, NgayLuu) VALUES
(1, 4, '2026-10-01T09:00:00'),
(1, 1, '2026-10-01T09:05:00'),
(2, 3, '2026-10-02T09:00:00'),
(2, 5, '2026-10-02T09:05:00'),
(3, 2, '2026-10-03T09:00:00'),
(4, 1, '2026-10-04T09:00:00'),
(5, 5, '2026-10-05T09:00:00');

INSERT INTO dbo.DonHang
    (MaDon, NgayDat, PhiVanChuyen, GiaTriGiamGia, TenNguoiNhan, SDTNguoiNhan, DiaChiGiao, TrangThai, HoanThanhLuc, MaKH, MaGG, MaNV)
VALUES
(1, '2026-10-10T09:00:00', 20000, 10000, N'Nguyễn Văn An', '0901000001', N'12 Nguyễn Trãi, Phường Bến Thành, Quận 1, TP.HCM', N'HOAN_THANH', '2026-10-15T15:00:00', 1, 4, 7),
(2, '2026-10-14T10:00:00', 20000, 0, N'Đỗ Minh Khang', '0912000007', N'33 Hai Bà Trưng, Phường Tân Định, Quận 1, TP.HCM', N'DANG_GIAO', NULL, NULL, NULL, 7),
(3, '2026-10-18T11:00:00', 20000, 67350, N'Trần Thị Bình', '0901000002', N'88 Cách Mạng Tháng 8, Phường 6, Quận 3, TP.HCM', N'CHO_XAC_NHAN', NULL, 2, 3, 7),
(4, '2026-10-12T14:00:00', 20000, 0, N'Lê Minh Cường', '0901000003', N'21 Phan Xích Long, Phường 2, Quận Phú Nhuận, TP.HCM', N'DA_HUY', NULL, 3, NULL, 7),
(5, '2026-09-18T09:30:00', 20000, 0, N'Phạm Thu Dung', '0901000004', N'102 Võ Văn Ngân, Phường Bình Thọ, TP. Thủ Đức, TP.HCM', N'HOAN_THANH', '2026-09-20T16:00:00', 4, NULL, 10),
(6, '2026-10-20T08:00:00', 20000, 0, N'Vũ Hoàng Nam', '0912000008', N'77 Nguyễn Thị Minh Khai, Phường 5, Quận 3, TP.HCM', N'DANG_CHUAN_BI', NULL, NULL, NULL, 7),
(7, '2026-09-28T09:00:00', 20000, 0, N'Bùi Thanh Tùng', '0912000009', N'15 Trần Hưng Đạo, Phường 7, Quận 5, TP.HCM', N'HOAN_THANH', '2026-10-01T10:00:00', NULL, NULL, 10),
(9, '2026-10-03T09:00:00', 20000, 0, N'Trần Thị Bình', '0901000002', N'88 Cách Mạng Tháng 8, Phường 6, Quận 3, TP.HCM', N'HOAN_THANH', '2026-10-05T14:00:00', 2, NULL, 7);

INSERT INTO dbo.ChiTietDonHang (MaDon, STT, MaSP, STTPB, SoLuong, DonGiaMua) VALUES
(1, 1, 1, 1, 2, 180000),
(1, 2, 2, 1, 1, 240000),
(2, 1, 4, 1, 1, 359000),
(3, 1, 3, 1, 1, 449000),
(4, 1, 5, 1, 1, 229000),
(5, 1, 2, 1, 2, 240000),
(6, 1, 1, 2, 1, 180000),
(7, 1, 5, 1, 1, 229000),
(9, 1, 3, 1, 1, 449000);

INSERT INTO dbo.ThanhToan (MaTT, MaDon, PhuongThuc, SoTien, ThoiDiem, TrangThai, MaThamChieu, XacNhanLuc) VALUES
(1, 1, N'COD', 610000, '2026-10-10T09:00:00', N'THANH_CONG', N'COD-1', '2026-10-15T15:00:00'),
(2, 2, N'COD', 379000, '2026-10-14T10:00:00', N'CHO_XU_LY', N'COD-2', NULL),
(3, 3, N'CHUYEN_KHOAN', 401650, '2026-10-18T11:00:00', N'THANH_CONG', N'BANK-3', '2026-10-18T11:05:00'),
(4, 4, N'CHUYEN_KHOAN', 249000, '2026-10-12T14:00:00', N'THANH_CONG', N'BANK-4', '2026-10-12T14:05:00'),
(5, 5, N'COD', 500000, '2026-09-18T09:30:00', N'THANH_CONG', N'COD-5', '2026-09-20T16:00:00'),
(6, 6, N'COD', 200000, '2026-10-20T08:00:00', N'CHO_XU_LY', N'COD-6', NULL),
(7, 7, N'COD', 249000, '2026-09-28T09:00:00', N'THANH_CONG', N'COD-7', '2026-10-01T10:00:00'),
(8, 9, N'COD', 469000, '2026-10-03T09:00:00', N'THANH_CONG', N'COD-9', '2026-10-05T14:00:00');

INSERT INTO dbo.DanhGia (MaDG, MaDon, STT, TenHienThi, SoSao, NoiDung, Ngay, TrangThai) VALUES
(1, 1, 1, N'Nguyễn Văn An', 5, N'Vải mềm, thấm hút tốt, form chuẩn. Sẽ mua lại.', '2026-10-16T09:00:00', N'HIEN_THI'),
(2, 1, 2, N'Nguyễn Văn An', 4, N'Áo polo đẹp, cổ đứng form, giao hàng nhanh.', '2026-10-17T09:00:00', N'HIEN_THI'),
(3, 5, 1, N'Phạm Thu Dung', 5, N'Mặc rất thoải mái, đúng size.', '2026-09-25T09:00:00', N'HIEN_THI'),
(4, 7, 1, N'Bùi Thanh Tùng', 4, N'Áo thể thao nhẹ, thoáng khí.', '2026-10-03T09:00:00', N'HIEN_THI'),
(5, 9, 1, N'Trần Thị Bình', 5, N'Áo khoác chống nước tốt, đường may chắc chắn.', '2026-10-07T09:00:00', N'HIEN_THI');

INSERT INTO dbo.YeuCauDoiTra (MaYC, MaDon, STT, NgayTao, LoaiYeuCau, LyDo, SoLuong, SoTien, TrangThaiXuLy, MaNV, KetQua, GhiChuXuLy) VALUES
(1, 1, 1, '2026-10-18T09:00:00', N'DOI_SIZE', N'Áo hơi chật, muốn đổi lên size L', 1, 0, N'DA_DUYET', 9, N'CHAP_NHAN', N'Đổi size L, thu hồi áo cũ khi giao'),
(2, 4, 1, '2026-10-13T09:00:00', N'HOAN_TIEN', N'Đơn đã hủy sau khi thanh toán', 1, 249000, N'DA_DUYET', 9, N'CHAP_NHAN', N'Hoàn tiền chuyển khoản trong 3 ngày'),
(3, 5, 1, '2026-10-02T09:00:00', N'DOI_MAU', N'Muốn đổi sang màu đen', 1, 0, N'CHO_XU_LY', NULL, NULL, NULL),
(4, 7, 1, '2026-10-03T09:00:00', N'HOAN_TIEN', N'Sản phẩm không đúng mô tả', 1, 249000, N'TU_CHOI', 9, N'TU_CHOI', N'Quá hạn 60 ngày tính từ lúc hoàn thành'),
(5, 9, 1, '2026-10-06T09:00:00', N'DOI_SIZE', N'Đổi từ M sang L', 1, 0, N'HOAN_TAT', 9, N'CHAP_NHAN', N'Đã gửi áo mới cho khách');

-- Dong bo lai thuoc tinh dan xuat sau khi nap du lieu
UPDATE dh
SET dh.TongGiaTriHang = t.TongHang,
    dh.SoTienThanhToan = t.TongHang + dh.PhiVanChuyen - dh.GiaTriGiamGia
FROM dbo.DonHang AS dh
CROSS APPLY (
    SELECT ISNULL(SUM(CONVERT(DECIMAL(18,0), SoLuong) * DonGiaMua), 0) AS TongHang
    FROM dbo.ChiTietDonHang WHERE MaDon = dh.MaDon
) AS t;
GO
