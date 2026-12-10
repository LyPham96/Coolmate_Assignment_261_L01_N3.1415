import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomer();

  return (
    <div className="container">
      <div className="page-head">
        <h1>Tài khoản của tôi</h1>
      </div>
      <div className="account-layout">
        <aside className="account-nav">
          <div className="account-user">
            <b>{user.HoTen}</b>
            <span className="muted small">{user.Email}</span>
            <div className="small" style={{ marginTop: 6 }}>
              Hạng {user.TenHang || "Đồng"}
            </div>
          </div>
          <Link href="/account">Thông tin tài khoản</Link>
          <Link href="/account/orders">Đơn hàng của tôi</Link>
          <Link href="/account/addresses">Địa chỉ giao hàng</Link>
          <Link href="/account/wishlist">Sản phẩm yêu thích</Link>
          <Link href="/account/wallet">Ví ưu đãi</Link>
          <Link href="/account/points">Điểm thưởng</Link>
          <Link href="/membership">CoolClub</Link>
          {user.MaNV ? <Link href="/admin">Trang quản trị</Link> : null}
          <div style={{ padding: 16 }}>
            <form action={logoutAction}>
              <button className="btn btn-outline btn-sm btn-block" type="submit">
                Đăng xuất
              </button>
            </form>
          </div>
        </aside>
        <div className="account-content">{children}</div>
      </div>
    </div>
  );
}
