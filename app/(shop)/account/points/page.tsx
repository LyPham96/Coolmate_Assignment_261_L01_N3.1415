import { requireCustomer } from "@/lib/auth";
import { getCustomerProfile, getPoints } from "@/lib/queries";
import { dateTimeVN } from "@/lib/format";

export default async function PointsPage() {
  const user = await requireCustomer();
  const [profile, history] = await Promise.all([getCustomerProfile(user.MaKH), getPoints(user.MaKH)]);

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>Điểm thưởng CoolCash</h2>
        <span className="muted small">Hạng {profile?.TenHang || "Đồng"}</span>
      </div>

      <div className="membership-card" style={{ marginBottom: 20 }}>
        <div className="tier">Số dư điểm</div>
        <h3>{profile?.SoDiemHienCo || 0} điểm</h3>
        <div className="small" style={{ color: "#bbb" }}>
          Tổng chi tiêu tích lũy {Number(profile?.TongChiTieu || 0).toLocaleString("vi-VN")}đ
        </div>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Ngày</th>
              <th>Lý do</th>
              <th style={{ textAlign: "right" }}>Số điểm</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={3} className="muted">
                  Chưa có biến động điểm.
                </td>
              </tr>
            ) : (
              history.map((row) => (
                <tr key={row.STT}>
                  <td>{dateTimeVN(row.NgayPhatSinh)}</td>
                  <td>{row.LyDo}</td>
                  <td style={{ textAlign: "right", fontWeight: 700, color: row.SoLuongDiem < 0 ? "#b42121" : "#1c7a4a" }}>
                    {row.SoLuongDiem > 0 ? "+" : ""}
                    {row.SoLuongDiem}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
