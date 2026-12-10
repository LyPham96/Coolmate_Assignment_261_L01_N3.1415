# Coolmate Local - CO2013 (Nhóm 3.1415)

Web bán hàng thời trang chạy local, giao diện lấy cảm hứng trực tiếp từ
[coolmate.me](https://www.coolmate.me/), giới hạn đúng các nghiệp vụ và cấu trúc
cơ sở dữ liệu mô tả trong `main.pdf` / `main 2.pdf`.

## Công nghệ

- **Next.js 16** (App Router, Server Actions) + React 19 + TypeScript
- **Microsoft SQL Server 2022** (chạy bằng Docker)
- Driver `mssql`
- Dữ liệu seed tối thiểu: 10 tài khoản, 5 sản phẩm, 6 phiên bản, 8 đơn hàng

## Cấu trúc

```
app/                 Trang cửa hàng + khu quản trị
  (shop)/            Trang chủ, sản phẩm, giỏ hàng, thanh toán, tài khoản...
  admin/             Dashboard, sản phẩm, đơn hàng, hậu mãi, khuyến mãi...
  actions/           Server Actions (auth, cart, order, admin)
components/          Header, Footer, ProductCard, BuyBox...
lib/                 db, auth, cart, queries
sql/
  Chuong1.sql        26 bảng + index + view (đúng lược đồ trong PDF)
  Chuong2.sql        Thủ tục/hàm/trigger (lấy từ các file SQL trong repo)
  Seed.sql           Dữ liệu mẫu tối thiểu
scripts/db-init.mjs  Tạo database, chạy SQL, nạp seed
public/products/     Ảnh sản phẩm (đã tải về local)
```

## Chạy nhanh

Yêu cầu: Node.js >= 20, Docker Desktop đang chạy.

```bash
# 1. SQL Server (chỉ lần đầu)
docker run -d --name coolmate-sql \
  -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Coolmate@2026" -e "MSSQL_PID=Developer" \
  -p 1433:1433 -v coolmate-sql-data:/var/opt/mssql \
  mcr.microsoft.com/mssql/server:2022-latest

# 2. Cài dependency + tạo database + seed
npm install
cp .env.example .env.local   # nếu chưa có .env.local
npm run db:init

# 3. Chạy web
npm run dev
```

Mở http://localhost:3000

Các biến môi trường nằm trong `.env.local`:

```
DB_SERVER=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=Coolmate@2026
DB_NAME=Coolmate
SESSION_SECRET=...
```

Nếu container đã tồn tại: `docker start coolmate-sql`.
Muốn xóa và nạp lại dữ liệu sạch: `npm run db:reset`.

## Tài khoản demo

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Khách hàng | `khach01` (đến `khach05`) | `123456` |
| Quản trị viên | `admin` | `admin123` |
| Nhân viên bán hàng | `nvbh` | `admin123` |
| Nhân viên kho | `nvkho` | `admin123` |
| Nhân viên CSKH | `nvcskh` | `admin123` |

Đăng nhập quản trị tại `/login`, sau đó vào `/admin`.

## Luồng đã hiện thực

**Khách vãng lai**
- Duyệt/tìm/lọc sản phẩm theo danh mục, size, màu, chất liệu, giá
- Xem chi tiết, tồn kho khả dụng, đánh giá
- Giỏ hàng tạm thời, đặt hàng không cần đăng ký
- COD / chuyển khoản, áp mã giảm giá công khai
- Tra cứu đơn bằng mã đơn + số điện thoại
- Gửi đánh giá, yêu cầu đổi trả sau khi đơn hoàn thành (trong 60 ngày)

**Khách hàng**
- Đăng ký/đăng nhập, cập nhật hồ sơ
- Giỏ hàng lưu dài hạn, gộp giỏ khách khi đăng nhập
- Quản lý địa chỉ, địa chỉ mặc định
- Danh sách yêu thích
- Lịch sử đơn, hủy đơn khi chờ xác nhận/đang chuẩn bị
- Ví ưu đãi, điểm CoolCash, hạng thành viên

**Quản trị**
- Dashboard doanh thu (dùng `fn_TinhTongDoanhThu`), đơn gần đây, bán chạy, cảnh báo tồn
- Thêm/sửa/xóa sản phẩm qua `usp_ThemSanPham`, `usp_CapNhatSanPham`, `usp_XoaSanPham`
- Quản lý phiên bản (SKU/màu/size/giá) và tồn kho
- Cây danh mục, chặn chu trình
- Cập nhật trạng thái đơn theo quy trình; hoàn thành đơn tự chốt kho, cộng điểm, nâng hạng
- Duyệt/ẩn đánh giá, xử lý đổi trả
- Tạo mã giảm giá, sửa ngưỡng/tỷ lệ hạng thành viên
- Khóa/mở khóa tài khoản (ghi `LichSuQuanLy`)

## Ghi chú thiết kế

- 26 bảng đúng tên vật lý và khóa như bảng liệt kê trong `main 2.pdf`.
- Các thuộc tính dẫn xuất có view tương ứng: `v_DongHang`, `v_DonHang`,
  `v_SanPham`, `v_KhachHang`; `DonHang` cũng có cột tổng tiền được trigger
  cập nhật để phục vụ đơn hàng.
- Trigger kiểm tra giá bán ≤ giá niêm yết, đánh giá chỉ gắn đơn hoàn thành,
  điểm không âm, tự tính tổng tiền đơn.
- Các quy tắc còn lại (tồn kho, hủy đơn, mã giảm giá, 60 ngày đổi trả, chu trình
  danh mục, một địa chỉ mặc định) được kiểm soát trong transaction ở tầng ứng dụng.
- Không tạo thêm database/schema ngoài lược đồ mô tả trong PDF.
