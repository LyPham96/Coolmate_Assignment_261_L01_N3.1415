import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getCustomerProfile, getTiers } from "@/lib/queries";
import { vnd } from "@/lib/format";

export default async function MembershipPage() {
  const [user, tiers] = await Promise.all([getSessionUser(), getTiers()]);
  const profile = user?.MaKH ? await getCustomerProfile(user.MaKH) : null;

  const currentIndex = profile ? tiers.findIndex((t) => t.TenHang === profile.TenHang) : -1;
  const nextTier = currentIndex >= 0 ? tiers[currentIndex + 1] : null;
  const remaining = nextTier && profile ? Math.max(0, Number(nextTier.MucChiTieuToiThieu) - Number(profile.TongChiTieu)) : 0;
  const progress =
    nextTier && profile
      ? Math.min(100, Math.round((Number(profile.TongChiTieu) / Number(nextTier.MucChiTieuToiThieu)) * 100))
      : 100;

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <section className="club-banner" style={{ marginTop: 24 }}>
        <div>
          <div className="eyebrow" style={{ color: "#f26522" }}>
            CoolClub
          </div>
          <h2>
            Thành viên <span>CoolClub</span>
          </h2>
          <p>
            Mua sắm, tích điểm và nhận hoàn thưởng CoolCash. Hạng thành viên càng cao,
            tỷ lệ ưu đãi càng lớn.
          </p>
          <div className="club-perks">
            <span className="club-perk">Tích điểm mỗi đơn</span>
            <span className="club-perk">Voucher thành viên</span>
            <span className="club-perk">Hoàn tiền CoolCash</span>
            <span className="club-perk">Ưu đãi sinh nhật</span>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          {profile ? (
            <div style={{ color: "#fff" }}>
              <div className="muted small" style={{ color: "#aaa" }}>
                Hạng hiện tại
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, textTransform: "uppercase" }}>
                {profile.TenHang || "Đồng"}
              </div>
              <div className="small" style={{ color: "#ddd" }}>
                {Number(profile.SoDiemHienCo)} điểm · Tổng chi tiêu {vnd(profile.TongChiTieu)}
              </div>
            </div>
          ) : (
            <Link href="/login?next=/membership" className="btn btn-orange">
              Đăng nhập để tích điểm
            </Link>
          )}
        </div>
      </section>

      {profile && nextTier ? (
        <div className="card-box" style={{ marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <b>
              Còn {vnd(remaining)} để lên hạng {nextTier.TenHang}
            </b>
            <span className="muted small">
              {vnd(profile.TongChiTieu)} / {vnd(nextTier.MucChiTieuToiThieu)}
            </span>
          </div>
          <div className="tier-bar" style={{ background: "#eee" }}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <h2>Các hạng thành viên</h2>
            <div className="sub">Hạng được xét theo tổng chi tiêu của các đơn đã hoàn thành</div>
          </div>
        </div>
        <div className="product-grid" style={{ gridTemplateColumns: `repeat(${Math.min(tiers.length, 4)}, 1fr)` }}>
          {tiers.map((tier) => {
            const active = profile?.TenHang === tier.TenHang;
            return (
              <div className="card-box" key={tier.MaHang} style={{ borderColor: active ? "#0b0b0b" : undefined }}>
                <div className="eyebrow" style={{ color: "#f26522", letterSpacing: 1 }}>
                  {active ? "Hạng của bạn" : `Hạng ${tier.MaHang}`}
                </div>
                <h3 style={{ fontSize: 22, fontWeight: 900, textTransform: "uppercase" }}>{tier.TenHang}</h3>
                <div className="summary-row">
                  <span>Chi tiêu tối thiểu</span>
                  <span>{vnd(tier.MucChiTieuToiThieu)}</span>
                </div>
                <div className="summary-row">
                  <span>Tỷ lệ ưu đãi</span>
                  <span>{Number(tier.TyLeUuDai)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="service-row">
          <div className="service-item">
            <div>
              <b>Tích điểm</b>
              <span>1 điểm cho mỗi 10.000đ của đơn hoàn thành</span>
            </div>
          </div>
          <div className="service-item">
            <div>
              <b>Ví ưu đãi</b>
              <span>Lưu mã giảm giá để dùng cho lần sau</span>
            </div>
          </div>
          <div className="service-item">
            <div>
              <b>CoolCash</b>
              <span>Điểm thưởng quy đổi khi mua sắm</span>
            </div>
          </div>
          <div className="service-item">
            <div>
              <b>Quyền lợi riêng</b>
              <span>Ưu đãi theo hạng thành viên</span>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/products" className="btn btn-black">
            Mua sắm ngay
          </Link>
          {profile ? (
            <Link href="/account/wallet" className="btn btn-outline">
              Ví ưu đãi của tôi
            </Link>
          ) : (
            <Link href="/register" className="btn btn-outline">
              Đăng ký thành viên
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
