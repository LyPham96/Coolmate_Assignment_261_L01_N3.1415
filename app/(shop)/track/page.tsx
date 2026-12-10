import Link from "next/link";
import { getOrderDetail } from "@/lib/queries";
import { ORDER_STATUS } from "@/lib/constants";
import { dateTimeVN, vnd } from "@/lib/format";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function TrackPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const maDon = Number(first(sp.maDon)) || 0;
  const sdt = first(sp.sdt);
  let order = null;
  let error = "";

  if (maDon && sdt) {
    const found = await getOrderDetail(maDon);
    if (!found || found.SDTNguoiNhan.replace(/\D/g, "") !== sdt.replace(/\D/g, "")) {
      error = "Không tìm thấy đơn hàng với mã đơn và số điện thoại này.";
    } else {
      order = found;
    }
  }

  return (
    <div className="container" style={{ maxWidth: 860 }}>
      <div className="page-head">
        <h1>Tra cứu đơn hàng</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Khách vãng lai có thể tra cứu trạng thái đơn hàng bằng mã đơn và số điện thoại đặt hàng.
        </p>
      </div>

      <Notice error={error} />

      <div className="card-box" style={{ marginBottom: 24 }}>
        <form method="get" action="/track" className="inline-form">
          <div>
            <label className="field-label">Mã đơn hàng</label>
            <input name="maDon" type="number" defaultValue={maDon || ""} placeholder="Ví dụ: 6" required />
          </div>
          <div>
            <label className="field-label">Số điện thoại nhận hàng</label>
            <input name="sdt" defaultValue={sdt} placeholder="0912000008" required />
          </div>
          <button className="btn btn-black" type="submit">
            Tra cứu
          </button>
        </form>
      </div>

      {order ? (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>Đơn hàng #{order.MaDon}</h2>
              <div className="muted small">Đặt lúc {dateTimeVN(order.NgayDat)}</div>
            </div>
            <span className={`status-pill ${ORDER_STATUS[order.TrangThai]?.tone || "wait"}`}>
              {ORDER_STATUS[order.TrangThai]?.label || order.TrangThai}
            </span>
          </div>
          <div className="summary-row" style={{ marginTop: 12 }}>
            <span>Người nhận</span>
            <span>
              {order.TenNguoiNhan} · {order.SDTNguoiNhan}
            </span>
          </div>
          <div className="summary-row">
            <span>Số sản phẩm</span>
            <span>{order.lines.reduce((s, l) => s + l.SoLuong, 0)}</span>
          </div>
          <div className="summary-row total">
            <span>Số tiền thanh toán</span>
            <span>{vnd(Number(order.SoTienThanhToan))}</span>
          </div>
          <div style={{ marginTop: 14 }}>
            <Link
              href={`/orders/${order.MaDon}?sdt=${encodeURIComponent(sdt)}`}
              className="btn btn-black btn-sm"
            >
              Xem chi tiết &amp; thao tác
            </Link>
          </div>
        </div>
      ) : !maDon ? (
        <div className="empty-box">
          Nhập mã đơn và số điện thoại để xem trạng thái đơn hàng.
          <div style={{ marginTop: 12 }}>
            Đơn vãng lai mẫu: mã <b>6</b> · SĐT <b>0912000008</b>
          </div>
        </div>
      ) : null}
    </div>
  );
}
