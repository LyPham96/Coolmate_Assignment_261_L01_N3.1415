import Link from "next/link";
import { getCartLines, cartTotals } from "@/lib/cart";
import { getSessionUser } from "@/lib/auth";
import { vnd } from "@/lib/format";
import { updateCartAction, removeCartAction } from "@/app/actions/cart";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function CartPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [lines, user] = await Promise.all([getCartLines(), getSessionUser()]);
  const totals = cartTotals(lines);

  return (
    <div className="container">
      <div className="page-head">
        <h1>Giỏ hàng</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          {user?.MaKH
            ? "Giỏ hàng được lưu vào tài khoản của bạn."
            : "Giỏ hàng tạm thời cho khách vãng lai."}{" "}
          {totals.count > 0 ? `(${totals.count} sản phẩm)` : ""}
        </p>
      </div>

      <Notice error={first(sp.error)} />

      {lines.length === 0 ? (
        <div className="empty-box" style={{ marginBottom: 60 }}>
          Giỏ hàng của bạn đang trống.
          <div style={{ marginTop: 16 }}>
            <Link href="/products" className="btn btn-black">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart-layout">
          <div>
            {lines.map((line) => (
              <div className="cart-line" key={`${line.MaSP}-${line.STTPB}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={line.HinhAnh || "/products/polo.jpg"} alt={line.TenSP} />
                <div>
                  <Link href={`/products/${line.MaSP}`}>
                    <h3>{line.TenSP}</h3>
                  </Link>
                  <div className="meta">
                    {line.MauSac} / {line.KichCo} · SKU {line.SKU}
                  </div>
                  <div className="line-price">{vnd(Number(line.GiaBan))}</div>
                  <div className="cart-actions">
                    <div className="qty" style={{ height: 32 }}>
                      <form action={updateCartAction}>
                        <input type="hidden" name="maSP" value={line.MaSP} />
                        <input type="hidden" name="sttp" value={line.STTPB} />
                        <input type="hidden" name="quantity" value={line.SoLuong - 1} />
                        <button type="submit" aria-label="Giảm số lượng">
                          −
                        </button>
                      </form>
                      <input value={line.SoLuong} readOnly aria-label="Số lượng" />
                      <form action={updateCartAction}>
                        <input type="hidden" name="maSP" value={line.MaSP} />
                        <input type="hidden" name="sttp" value={line.STTPB} />
                        <input type="hidden" name="quantity" value={line.SoLuong + 1} />
                        <button type="submit" aria-label="Tăng số lượng">
                          +
                        </button>
                      </form>
                    </div>
                    <form action={removeCartAction}>
                      <input type="hidden" name="maSP" value={line.MaSP} />
                      <input type="hidden" name="sttp" value={line.STTPB} />
                      <button className="btn-ghost" type="submit">
                        Xóa
                      </button>
                    </form>
                  </div>
                </div>
                <div style={{ textAlign: "right", fontWeight: 800 }}>
                  {vnd(Number(line.GiaBan) * line.SoLuong)}
                </div>
              </div>
            ))}
            <div style={{ marginTop: 18 }}>
              <Link href="/products" className="btn btn-outline btn-sm">
                ← Tiếp tục mua sắm
              </Link>
            </div>
          </div>

          <aside className="summary-box">
            <h3>Tóm tắt đơn hàng</h3>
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
              <span>Áp dụng ở bước thanh toán</span>
            </div>
            <div className="summary-row total">
              <span>Tạm tính</span>
              <span>{vnd(totals.total)}</span>
            </div>
            <Link href="/checkout" className="btn btn-orange btn-block">
              Tiến hành thanh toán
            </Link>
            <div className="muted small" style={{ marginTop: 12 }}>
              Miễn phí đổi trả 60 ngày. Thanh toán COD hoặc chuyển khoản.
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
