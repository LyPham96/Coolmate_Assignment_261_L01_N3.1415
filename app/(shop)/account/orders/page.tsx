import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/queries";
import { dateTimeVN, vnd } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/constants";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await requireCustomer();
  const orders = await getCustomerOrders(user.MaKH);

  return (
    <>
      <Notice error={first(sp.error)} />
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>Đơn hàng của tôi</h2>
        <Link href="/track" className="link-all">
          Tra cứu đơn vãng lai
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="empty-box">
          Bạn chưa có đơn hàng nào.
          <div style={{ marginTop: 14 }}>
            <Link href="/products" className="btn btn-black btn-sm">
              Mua sắm ngay
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {orders.map((order) => {
            const status = ORDER_STATUS[order.TrangThai] || { label: order.TrangThai, tone: "wait" };
            return (
              <div className="panel" key={order.MaDon} style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.HinhAnh || "/products/polo.jpg"}
                  alt=""
                  style={{ width: 62, height: 78, objectFit: "cover", background: "#f5f5f5" }}
                />
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <b>Đơn #{order.MaDon}</b>
                    <span className={`status-pill ${status.tone}`}>{status.label}</span>
                  </div>
                  <div className="muted small" style={{ marginTop: 4 }}>
                    {dateTimeVN(order.NgayDat)} · {order.SoMon} sản phẩm
                  </div>
                  <div style={{ fontWeight: 800, marginTop: 6 }}>{vnd(Number(order.SoTienThanhToan))}</div>
                </div>
                <Link href={`/orders/${order.MaDon}`} className="btn btn-outline btn-sm">
                  Xem chi tiết
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
