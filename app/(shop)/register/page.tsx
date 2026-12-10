import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { registerAction } from "@/app/actions/auth";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(user.MaNV ? "/admin" : "/account");

  return (
    <div className="auth-wrap">
      <div className="auth-card" style={{ maxWidth: 470 }}>
        <div className="club-logo">COOL CLUB</div>
        <h1>Tạo tài khoản Coolmate</h1>
        <p className="muted small">
          Lưu giỏ hàng, địa chỉ giao hàng và nhận ưu đãi thành viên.
        </p>
        <div style={{ height: 16 }} />
        <Notice error={first(sp.error)} />
        <form action={registerAction}>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Họ *</label>
              <input name="ho" required placeholder="Nguyễn" />
            </div>
            <div className="field">
              <label className="field-label">Tên đệm</label>
              <input name="tenDem" placeholder="Văn" />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Tên *</label>
            <input name="ten" required placeholder="An" />
          </div>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Tên đăng nhập *</label>
              <input name="username" required minLength={3} placeholder="khach06" />
            </div>
            <div className="field">
              <label className="field-label">Số điện thoại *</label>
              <input name="phone" required placeholder="0901234567" />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Email *</label>
            <input name="email" type="email" required placeholder="email@example.com" />
          </div>
          <div className="field">
            <label className="field-label">Mật khẩu *</label>
            <input name="password" type="password" required minLength={6} placeholder="Ít nhất 6 ký tự" />
          </div>
          <button className="btn btn-orange btn-block" type="submit">
            Đăng ký
          </button>
        </form>
        <div className="auth-foot">
          <span>Đã có tài khoản?</span>
          <Link href="/login">Đăng nhập</Link>
        </div>
      </div>
    </div>
  );
}
