import Link from "next/link";
import { redirect } from "next/navigation";
import { cartTotals, getCartLines } from "@/lib/cart";
import { getSessionUser } from "@/lib/auth";
import { getAddresses, getPublicDiscounts } from "@/lib/queries";
import { vnd } from "@/lib/format";
import { placeOrderAction } from "@/app/actions/orders";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [lines, user] = await Promise.all([getCartLines(), getSessionUser()]);
  if (lines.length === 0) redirect("/cart");

  const totals = cartTotals(lines);
  const addresses = user?.MaKH ? await getAddresses(user.MaKH) : [];
  const defaultAddress = addresses.find((a) => a.MacDinh) || addresses[0];
  const discounts = await getPublicDiscounts();

  return (
    <div className="container">
      <div className="page-head">
        <h1>Thanh toán</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          {user?.MaKH ? `Xin chào ${user.HoTen}` : "Đặt hàng không cần đăng ký"}
        </p>
      </div>

      <Notice error={first(sp.error)} />

      <form action={placeOrderAction}>
        <div className="checkout-grid">
          <div>
            <div className="form-section">
              <h2>Thông tin nhận hàng</h2>
              <div className="field">
                <label className="field-label">Họ và tên người nhận *</label>
                <input
                  name="tenNguoiNhan"
                  defaultValue={defaultAddress?.TenNguoiNhan || user?.HoTen || ""}
                  required
                  placeholder="Nguyễn Văn An"
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label className="field-label">Số điện thoại *</label>
                  <input
                    name="sdt"
                    defaultValue={defaultAddress?.SDT || ""}
                    required
                    placeholder="0901234567"
                  />
                </div>
                <div className="field">
                  <label className="field-label">Email (không bắt buộc)</label>
                  <input name="email" type="email" defaultValue={user?.Email || ""} placeholder="email@example.com" />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Địa chỉ giao hàng *</label>
                <input
                  name="diaChi"
                  defaultValue={defaultAddress?.DiaChiChiTiet || ""}
                  required
                  placeholder="Số nhà, đường, phường, quận, tỉnh/thành phố"
                />
              </div>
              {addresses.length > 0 ? (
                <div className="muted small">
                  Địa chỉ mặc định được điền tự động. Bạn có thể sửa trực tiếp cho đơn này.
                </div>
              ) : null}
            </div>

            <div className="form-section">
              <h2>Phương thức vận chuyển</h2>
              <div className="radio-card">
                <input type="radio" checked readOnly />
                <div>
                  <b>Giao hàng tiêu chuẩn</b>
                  <span>2 - 4 ngày làm việc · {vnd(totals.shipping)}</span>
                </div>
                <b style={{ marginLeft: "auto" }}>{vnd(totals.shipping)}</b>
              </div>
            </div>

            <div className="form-section">
              <h2>Mã giảm giá</h2>
              <div className="field">
                <input name="maGiamGia" placeholder="Nhập mã giảm giá (nếu có)" style={{ textTransform: "uppercase" }} />
              </div>
              <div className="muted small">
                Mã công khai:{" "}
                {discounts.length === 0
                  ? "Hiện không có mã khả dụng."
                  : discounts.map((d) => `${d.Ten} (${d.Loai === "PHAN_TRAM" ? `${d.GiaTri}%` : vnd(d.GiaTri)}, đơn từ ${vnd(d.DonToiThieu)})`).join(" · ")}
              </div>
              <div className="muted small" style={{ marginTop: 4 }}>
                Mã thành viên cần lưu vào ví ưu đãi trước khi thanh toán.
              </div>
            </div>

            <div className="form-section">
              <h2>Phương thức thanh toán</h2>
              <label className="radio-card">
                <input type="radio" name="phuongThuc" value="COD" defaultChecked />
                <div>
                  <b>Thanh toán khi nhận hàng (COD)</b>
                  <span>Thanh toán bằng tiền mặt khi shipper giao hàng</span>
                </div>
              </label>
              <label className="radio-card">
                <input type="radio" name="phuongThuc" value="CHUYEN_KHOAN" />
                <div>
                  <b>Chuyển khoản ngân hàng</b>
                  <span>Đơn hàng được xác nhận thanh toán ngay khi đặt</span>
                </div>
              </label>
            </div>
          </div>

          <aside className="summary-box">
            <h3>Đơn hàng của bạn</h3>
            <div className="order-items">
              {lines.map((line) => (
                <div className="order-item" key={`${line.MaSP}-${line.STTPB}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={line.HinhAnh || "/products/polo.jpg"} alt={line.TenSP} />
                  <div className="grow">
                    <div>{line.TenSP}</div>
                    <div className="muted">
                      {line.MauSac} / {line.KichCo} · SL {line.SoLuong}
                    </div>
                  </div>
                  <div>{vnd(Number(line.GiaBan) * line.SoLuong)}</div>
                </div>
              ))}
            </div>
            <div className="summary-row">
              <span>Tiền hàng</span>
              <span>{vnd(totals.goods)}</span>
            </div>
            <div className="summary-row">
              <span>Phí vận chuyển</span>
              <span>{vnd(totals.shipping)}</span>
            </div>
            <div className="summary-row">
              <span>Giảm giá</span>
              <span>Trừ khi áp dụng mã</span>
            </div>
            <div className="summary-row total">
              <span>Tổng cộng</span>
              <span>{vnd(totals.total)}</span>
            </div>
            <button type="submit" className="btn btn-orange btn-block">
              Đặt hàng
            </button>
            <div className="muted small" style={{ marginTop: 10 }}>
              Bằng việc đặt hàng, bạn đồng ý với chính sách mua hàng của Coolmate.
            </div>
            <div style={{ marginTop: 12 }}>
              <Link href="/cart" className="btn-ghost">
                ← Quay lại giỏ hàng
              </Link>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}
