import Link from "next/link";
import { getAdminOrders } from "@/lib/queries";
import { dateTimeVN, vnd } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "@/lib/constants";
import { updateOrderStatusAction, confirmPaymentAction } from "@/app/actions/admin";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const NEXT: Record<string, { value: string; label: string }[]> = {
  CHO_XAC_NHAN: [
    { value: "DANG_CHUAN_BI", label: "Chuyển: Đang chuẩn bị" },
    { value: "DA_HUY", label: "Hủy đơn" },
  ],
  DANG_CHUAN_BI: [
    { value: "DANG_GIAO", label: "Chuyển: Đang giao" },
    { value: "DA_HUY", label: "Hủy đơn" },
  ],
  DANG_GIAO: [{ value: "HOAN_THANH", label: "Chuyển: Hoàn thành" }],
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = first(sp.status);
  const orders = await getAdminOrders(status || undefined);
  const tabs = [{ key: "", label: "Tất cả" }, ...Object.entries(ORDER_STATUS).map(([key, v]) => ({ key, label: v.label }))];

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Đơn hàng</h1>
          <div className="sub">{orders.length} đơn · cập nhật trạng thái theo quy trình</div>
        </div>
      </div>

      <Notice
        error={first(sp.error)}
        success={first(sp.ok) === "status" ? "Đã cập nhật trạng thái đơn hàng." : first(sp.ok) === "paid" ? "Đã xác nhận thanh toán." : undefined}
      />

      <div className="admin-tabs">
        {tabs.map((tab) => (
          <Link
            key={tab.key || "all"}
            href={tab.key ? `/admin/orders?status=${tab.key}` : "/admin/orders"}
            className={status === tab.key ? "active" : ""}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="table-wrap" style={{ background: "#fff" }}>
        <table className="data">
          <thead>
            <tr>
              <th>Mã</th>
              <th>Ngày đặt</th>
              <th>Người nhận</th>
              <th>SP</th>
              <th style={{ textAlign: "right" }}>Số tiền</th>
              <th>Thanh toán</th>
              <th>Trạng thái</th>
              <th>Cập nhật</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">
                  Không có đơn hàng.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.MaDon}>
                  <td>
                    <Link href={`/admin/orders/${order.MaDon}`} style={{ textDecoration: "underline", fontWeight: 700 }}>
                      #{order.MaDon}
                    </Link>
                  </td>
                  <td>{dateTimeVN(order.NgayDat)}</td>
                  <td>
                    {order.TenNguoiNhan}
                    <div className="muted small">{order.SDTNguoiNhan}</div>
                  </td>
                  <td>{order.SoMon}</td>
                  <td style={{ textAlign: "right" }}>{vnd(Number(order.SoTienThanhToan))}</td>
                  <td>
                    <div className="small">{order.PhuongThuc ? PAYMENT_METHOD[order.PhuongThuc]?.split(" (")[0] : "—"}</div>
                    <div className="muted small">{order.TrangThaiTT ? PAYMENT_STATUS[order.TrangThaiTT] : "—"}</div>
                    {order.TrangThaiTT === "CHO_XU_LY" ? (
                      <form action={confirmPaymentAction} style={{ marginTop: 4 }}>
                        <input type="hidden" name="maDon" value={order.MaDon} />
                        <input type="hidden" name="back" value="/admin/orders" />
                        <button className="btn-ghost" type="submit">
                          Xác nhận thu tiền
                        </button>
                      </form>
                    ) : null}
                  </td>
                  <td>
                    <span className={`status-pill ${ORDER_STATUS[order.TrangThai]?.tone || "wait"}`}>
                      {ORDER_STATUS[order.TrangThai]?.label || order.TrangThai}
                    </span>
                  </td>
                  <td>
                    {NEXT[order.TrangThai] ? (
                      <form action={updateOrderStatusAction} className="order-status-form">
                        <input type="hidden" name="maDon" value={order.MaDon} />
                        <input type="hidden" name="back" value="/admin/orders" />
                        <select name="trangThai" defaultValue={NEXT[order.TrangThai][0].value}>
                          {NEXT[order.TrangThai].map((opt) => (
                            <option value={opt.value} key={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button className="btn btn-sm" type="submit">
                          Áp dụng
                        </button>
                      </form>
                    ) : (
                      <span className="muted small">—</span>
                    )}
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
