import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div>
          <Link href="/admin" className="admin-logo">
            COOL<span>MATE</span>
            <small>ADMIN CONSOLE</small>
          </Link>
        </div>
        <nav className="admin-nav">
          <Link href="/admin">Tổng quan</Link>
          <Link href="/admin/products">Sản phẩm &amp; tồn kho</Link>
          <Link href="/admin/categories">Danh mục</Link>
          <Link href="/admin/orders">Đơn hàng</Link>
          <Link href="/admin/support">Đánh giá &amp; đổi trả</Link>
          <Link href="/admin/marketing">Khuyến mãi &amp; hạng</Link>
          <Link href="/admin/customers">Khách hàng</Link>
          <Link href="/admin/accounts">Tài khoản &amp; quyền</Link>
          <Link href="/" target="_blank">
            ↗ Xem cửa hàng
          </Link>
        </nav>
        <div className="admin-user">
          <b>{user.HoTen}</b>
          {user.TenVaiTro || "Nhân viên"}
          <form action={logoutAction} style={{ marginTop: 10 }}>
            <button className="btn btn-sm btn-outline" type="submit" style={{ width: "100%" }}>
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
