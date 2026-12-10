import { requireCustomer } from "@/lib/auth";
import { getCustomerProfile, getTiers } from "@/lib/queries";
import { updateProfileAction } from "@/app/actions/auth";
import { vnd } from "@/lib/format";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await requireCustomer();
  const [profile, tiers] = await Promise.all([getCustomerProfile(user.MaKH), getTiers()]);
  if (!profile) return <div className="empty-box">Không tìm thấy hồ sơ khách hàng.</div>;

  const index = tiers.findIndex((t) => t.TenHang === profile.TenHang);
  const next = index >= 0 ? tiers[index + 1] : null;
  const progress = next
    ? Math.min(100, Math.round((Number(profile.TongChiTieu) / Number(next.MucChiTieuToiThieu)) * 100))
    : 100;

  return (
    <>
      <Notice
        error={first(sp.error)}
        success={first(sp.ok) === "1" ? "Đã cập nhật thông tin tài khoản." : undefined}
      />
      <div className="profile-grid">
        <form action={updateProfileAction} className="card-box">
          <h2 style={{ fontSize: 14, textTransform: "uppercase", marginBottom: 16 }}>Thông tin cá nhân</h2>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Họ *</label>
              <input name="ho" defaultValue={profile.Ho} required />
            </div>
            <div className="field">
              <label className="field-label">Tên đệm</label>
              <input name="tenDem" defaultValue={profile.TenDem || ""} />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Tên *</label>
            <input name="ten" defaultValue={profile.Ten} required />
          </div>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Email *</label>
              <input name="email" type="email" defaultValue={profile.Email} required />
            </div>
            <div className="field">
              <label className="field-label">Số điện thoại</label>
              <input name="phone" defaultValue={profile.SDT || ""} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Ngày sinh</label>
              <input name="ngaySinh" type="date" defaultValue={profile.NgaySinh ? String(profile.NgaySinh).slice(0, 10) : ""} />
            </div>
            <div className="field">
              <label className="field-label">Giới tính</label>
              <select name="gioiTinh" defaultValue={profile.GioiTinh || ""}>
                <option value="">Chọn</option>
                <option value="NAM">Nam</option>
                <option value="NU">Nữ</option>
                <option value="KHAC">Khác</option>
              </select>
            </div>
          </div>
          <div className="muted small" style={{ marginBottom: 12 }}>
            Tên đăng nhập: <b>{profile.TenDangNhap}</b>
          </div>
          <button className="btn btn-black" type="submit">
            Lưu thay đổi
          </button>
        </form>

        <aside>
          <div className="membership-card">
            <div className="tier">CoolClub Member</div>
            <h3>{profile.TenHang || "Đồng"}</h3>
            <div className="small" style={{ color: "#bbb" }}>
              {profile.TyLeUuDai ? `Ưu đãi ${Number(profile.TyLeUuDai)}%` : "Hạng khởi đầu"}
            </div>
            <div className="metrics">
              <div className="metric">
                <span>Tổng chi tiêu</span>
                <b>{vnd(profile.TongChiTieu)}</b>
              </div>
              <div className="metric">
                <span>Điểm hiện có</span>
                <b>{profile.SoDiemHienCo}</b>
              </div>
            </div>
            {next ? (
              <>
                <div className="small" style={{ color: "#bbb", marginTop: 14 }}>
                  Còn {vnd(Number(next.MucChiTieuToiThieu) - Number(profile.TongChiTieu))} để lên {next.TenHang}
                </div>
                <div className="tier-bar">
                  <span style={{ width: `${progress}%` }} />
                </div>
              </>
            ) : (
              <div className="small" style={{ color: "#bbb", marginTop: 14 }}>
                Bạn đang ở hạng cao nhất.
              </div>
            )}
          </div>
          <div className="card-box" style={{ marginTop: 14 }}>
            <div className="summary-row">
              <span>Số đơn đã hoàn thành</span>
              <span>{profile.TongChiTieu > 0 ? "Đã cập nhật" : "0"}</span>
            </div>
            <div className="summary-row">
              <span>Ngày sinh</span>
              <span>{profile.NgaySinh ? String(profile.NgaySinh).slice(0, 10) : "Chưa cập nhật"}</span>
            </div>
            <div className="summary-row">
              <span>Giới tính</span>
              <span>{profile.GioiTinh || "Chưa cập nhật"}</span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
