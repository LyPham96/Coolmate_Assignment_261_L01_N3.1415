import Link from "next/link";
import { getDashboard } from "@/lib/queries";
import { vnd, dateTimeVN } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/constants";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const data = await getDashboard();
  const totalOrders = data.counts.reduce((sum, c) => sum + Number(c.SoDon), 0);
  const completed = data.counts.find((c) => c.TrangThai === "HOAN_THANH");

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Tổng quan</h1>
          <div className="sub">Doanh thu, đơn hàng và tồn kho hôm nay</div>
        </div>
        <Link href="/admin/products/new" className="btn btn-black btn-sm">
          + Thêm sản phẩm
        </Link>
      </div>

      <Notice
        error={
          first(sp.error) ||
          (first(sp.denied) === "1" ? "Bạn không có quyền truy cập chức năng này." : undefined)
        }
      />

      <div className="stat-grid">
        <div className="stat-card">
          <span>Doanh thu tháng</span>
          <b>{vnd(data.revenue.DoanhThuThang || 0)}</b>
          <small>Tính trên đơn hoàn thành</small>
        </div>
        <div className="stat-card">
          <span>Doanh thu hôm nay</span>
          <b>{vnd(data.revenue.DoanhThuHomNay || 0)}</b>
          <small>{new Date().toLocaleDateString("vi-VN")}</small>
        </div>
        <div className="stat-card">
          <span>Tổng đơn hàng</span>
          <b>{totalOrders}</b>
          <small>{completed ? `${completed.SoDon} đơn hoàn thành` : "Chưa có đơn hoàn thành"}</small>
        </div>
        <div className="stat-card">
          <span>Tồn kho thấp</span>
          <b>{data.low.length}</b>
          <small>Phiên bản dưới ngưỡng cảnh báo</small>
        </div>
      </div>

      <div className="admin-cols">
        <div>
          <div className="admin-card">
            <h2>Đơn hàng gần đây</h2>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Ngày</th>
                    <th>Người nhận</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: "right" }}>Thanh toán</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((order) => (
                    <tr key={order.MaDon}>
                      <td>
                        <Link href={`/admin/orders/${order.MaDon}`} style={{ textDecoration: "underline" }}>
                          #{order.MaDon}
                        </Link>
                      </td>
                      <td>{dateTimeVN(order.NgayDat)}</td>
                      <td>{order.TenNguoiNhan}</td>
                      <td>
                        <span className={`status-pill ${ORDER_STATUS[order.TrangThai]?.tone || "wait"}`}>
                          {ORDER_STATUS[order.TrangThai]?.label || order.TrangThai}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>{vnd(Number(order.SoTienThanhToan))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <h2>Sản phẩm bán chạy</h2>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Sản phẩm</th>
                    <th style={{ textAlign: "right" }}>Đã bán</th>
                    <th style={{ textAlign: "right" }}>Đánh giá</th>
                  </tr>
                </thead>
                <tbody>
                  {data.top.map((p) => (
                    <tr key={p.MaSP}>
                      <td>{p.MaSP}</td>
                      <td>{p.TenSP}</td>
                      <td style={{ textAlign: "right" }}>{p.SoLuongDaBan}</td>
                      <td style={{ textAlign: "right" }}>{Number(p.DiemDanhGiaTB).toFixed(1)} ★</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          <div className="admin-card">
            <h2>Cảnh báo tồn kho</h2>
            {data.low.length === 0 ? (
              <p className="muted small">Không có phiên bản nào dưới ngưỡng.</p>
            ) : (
              data.low.map((row) => (
                <div key={`${row.MaSP}-${row.STT}`} className="summary-row">
                  <span>
                    {row.TenSP}
                    <span className="muted small"> · {row.SKU}</span>
                  </span>
                  <b style={{ color: row.KhaDung <= 0 ? "#b42121" : "#8a5a00" }}>{row.KhaDung}</b>
                </div>
              ))
            )}
            <div style={{ marginTop: 10 }}>
              <Link href="/admin/products" className="btn btn-outline btn-sm">
                Quản lý tồn kho
              </Link>
            </div>
          </div>

          <div className="admin-card">
            <h2>Khách hàng chi tiêu cao</h2>
            {data.customers.length === 0 ? (
              <p className="muted small">Chưa có dữ liệu.</p>
            ) : (
              data.customers.map((c) => (
                <div key={c.MaKH} className="summary-row">
                  <span>
                    {c.HoTen}
                    <span className="muted small"> · {c.TenHang}</span>
                  </span>
                  <b>{vnd(c.TongChiTieu)}</b>
                </div>
              ))
            )}
            <div style={{ marginTop: 10 }}>
              <Link href="/admin/customers" className="btn btn-outline btn-sm">
                Xem tất cả
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
