import { getAdminCustomers } from "@/lib/queries";
import { dateTimeVN, vnd } from "@/lib/format";

export default async function AdminCustomersPage() {
  const customers = await getAdminCustomers();
  const totalSpend = customers.reduce((sum, c) => sum + Number(c.TongChiTieu), 0);

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Khách hàng</h1>
          <div className="sub">{customers.length} khách hàng · tổng chi tiêu {vnd(totalSpend)}</div>
        </div>
      </div>

      <div className="table-wrap" style={{ background: "#fff" }}>
        <table className="data">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Liên hệ</th>
              <th>Hạng</th>
              <th style={{ textAlign: "right" }}>Đơn hoàn thành</th>
              <th style={{ textAlign: "right" }}>Tổng chi tiêu</th>
              <th style={{ textAlign: "right" }}>Điểm</th>
              <th>Ngày tạo</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">
                  Chưa có khách hàng.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.MaKH}>
                  <td>
                    <b>{c.HoTen}</b>
                    <div className="muted small">#{c.MaKH}</div>
                  </td>
                  <td>
                    {c.Email}
                    <div className="muted small">{c.SDT || "—"}</div>
                  </td>
                  <td>{c.TenHang || "Đồng"}</td>
                  <td style={{ textAlign: "right" }}>{c.SoDonHoanThanh}</td>
                  <td style={{ textAlign: "right" }}>{vnd(c.TongChiTieu)}</td>
                  <td style={{ textAlign: "right" }}>{c.SoDiemHienCo}</td>
                  <td>{dateTimeVN(c.NgayTao)}</td>
                  <td>
                    <span className={`status-pill ${c.TrangThai === "BI_KHOA" ? "cancel" : "done"}`}>
                      {c.TrangThai === "BI_KHOA" ? "Bị khóa" : c.TrangThai}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>
        Khóa / mở khóa tài khoản được thực hiện tại trang Tài khoản &amp; quyền.
      </p>
    </>
  );
}
