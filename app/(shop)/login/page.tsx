import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loginAction } from "@/app/actions/auth";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(user.MaNV ? "/admin" : "/account");
  const next = first(sp.next);

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="club-logo">COOL CLUB</div>
        <h1>Rất nhiều đặc quyền và quyền lợi mua sắm đang chờ bạn</h1>
        <p className="muted small">Quyền lợi dành riêng cho thành viên CoolClub</p>

        <div className="perks">
          <div className="perk">Voucher ưu đãi</div>
          <div className="perk">Quà tặng độc quyền</div>
          <div className="perk">Hoàn tiền CoolCash</div>
        </div>

        <Notice error={first(sp.error)} />

        <div className="social-row">
          <button type="button" className="social-btn" disabled title="Bản demo chưa tích hợp">
            G Google
          </button>
          <button type="button" className="social-btn" disabled title="Bản demo chưa tích hợp">
            f Facebook
          </button>
          <button type="button" className="social-btn" disabled title="Bản demo chưa tích hợp">
            ✉ Email
          </button>
        </div>
        <p className="muted small" style={{ marginBottom: 14 }}>
          Đăng nhập bằng tài khoản Coolmate
        </p>

        <form action={loginAction}>
          <input type="hidden" name="next" value={next} />
          <div className="field">
            <label className="field-label">Tên đăng nhập</label>
            <input name="username" required placeholder="Tên đăng nhập hoặc email" autoComplete="username" />
          </div>
          <div className="field">
            <label className="field-label">Mật khẩu</label>
            <input name="password" type="password" required placeholder="Mật khẩu" autoComplete="current-password" />
          </div>
          <button className="btn btn-black btn-block" type="submit">
            Đăng nhập
          </button>
        </form>

        <div className="auth-foot">
          <Link href="/register">Đăng ký tài khoản mới</Link>
          <a href="#">Quên mật khẩu?</a>
        </div>
        <div className="auth-foot">
          <span>Bạn chưa biết mua gì?</span>
          <Link href="/products">Xem sản phẩm</Link>
        </div>

        <div className="empty-box" style={{ marginTop: 18, padding: 12, textAlign: "left" }}>
          <b className="small">Tài khoản demo</b>
          <div className="muted small">Khách: khach01 / 123456</div>
          <div className="muted small">Quản trị: admin / admin123</div>
        </div>
      </div>
    </div>
  );
}
