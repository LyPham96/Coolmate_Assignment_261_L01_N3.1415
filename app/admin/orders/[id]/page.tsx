import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderDetail } from "@/lib/queries";
import { dateTimeVN, vnd } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, RETURN_STATUS, RETURN_TYPE } from "@/lib/constants";
import { updateOrderStatusAction, confirmPaymentAction } from "@/app/actions/admin";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const NEXT: Record<string, { value: string; label: string }[]> = {
  CHO_XAC_NHAN: [
    { value: "DANG_CHUAN_BI", label: "Xác nhận & chuyển sang chuẩn bị" },
    { value: "DA_HUY", label: "Hủy đơn" },
  ],
  DANG_CHUAN_BI: [
    { value: "DANG_GIAO", label: "Bàn giao vận chuyển" },
    { value: "DA_HUY", label: "Hủy đơn" },
  ],
  DANG_GIAO: [{ value: "HOAN_THANH", label: "Xác nhận giao thành công" }],
};

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrderDetail(Number(id));
  if (!order) notFound();
  const status = ORDER_STATUS[order.TrangThai] || { label: order.TrangThai, tone: "wait" };
  const back = `/admin/orders/${order.MaDon}`;

  return (
    <>
      <Link href="/admin/orders" className="back-link">
        ← Danh sách đơn hàng
      </Link>
      <div className="admin-top">
        <div>
          <h1>Đơn hàng #{order.MaDon}</h1>
          <div className="sub">
            {dateTimeVN(order.NgayDat)} · {order.TenNguoiNhan} · {order.SDTNguoiNhan}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className={`status-pill ${status.tone}`}>{status.label}</span>
          <Link href={`/orders/${order.MaDon}`} className="btn btn-sm" target="_blank">
            Xem như khách ↗
          </Link>
        </div>
      </div>

      <Notice
        error={first(sp.error)}
        success={first(sp.ok) === "status" ? "Đã cập nhật trạng thái." : first(sp.ok) === "paid" ? "Đã xác nhận thanh toán." : undefined}
      />

      <div className="admin-cols">
        <div>
          <div className="admin-card">
            <h2>Sản phẩm trong đơn</h2>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Phân loại</th>
                    <th style={{ textAlign: "right" }}>SL</th>
                    <th style={{ textAlign: "right" }}>Đơn giá</th>
                    <th style={{ textAlign: "right" }}>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((line) => (
                    <tr key={line.STT}>
                      <td>{line.TenSP}</td>
                      <td>
                        {line.MauSac} / {line.KichCo}
                        <div className="muted small">{line.SKU}</div>
                      </td>
                      <td style={{ textAlign: "right" }}>{line.SoLuong}</td>
                      <td style={{ textAlign: "right" }}>{vnd(Number(line.DonGiaMua))}</td>
                      <td style={{ textAlign: "right" }}>{vnd(Number(line.DonGiaMua) * line.SoLuong)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <h2>Yêu cầu đổi trả</h2>
            {order.returns.length === 0 ? (
              <p className="muted small">Không có yêu cầu.</p>
            ) : (
              order.returns.map((r) => (
                <div key={r.MaYC} className="summary-row" style={{ alignItems: "flex-start" }}>
                  <span>
                    <b>#{r.MaYC}</b> · {RETURN_TYPE[r.LoaiYeuCau]} · SL {r.SoLuong}
                    <div className="muted small">
                      {r.LyDo} {r.GhiChuXuLy ? `· ${r.GhiChuXuLy}` : ""}
                    </div>
                  </span>
                  <span>{RETURN_STATUS[r.TrangThaiXuLy]}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="admin-card">
            <h2>Tóm tắt</h2>
            <div className="summary-row">
              <span>Tiền hàng</span>
              <span>{vnd(Number(order.TongGiaTriHang))}</span>
            </div>
            <div className="summary-row">
              <span>Phí vận chuyển</span>
              <span>{vnd(Number(order.PhiVanChuyen))}</span>
            </div>
            <div className="summary-row">
              <span>Giảm giá</span>
              <span>-{vnd(Number(order.GiaTriGiamGia))}</span>
            </div>
            <div className="summary-row total">
              <span>Thanh toán</span>
              <span>{vnd(Number(order.SoTienThanhToan))}</span>
            </div>
          </div>

          <div className="admin-card">
            <h2>Thanh toán</h2>
            <div className="summary-row">
              <span>Phương thức</span>
              <span>{order.PhuongThuc ? PAYMENT_METHOD[order.PhuongThuc] : "—"}</span>
            </div>
            <div className="summary-row">
              <span>Trạng thái</span>
              <span>{order.TrangThaiTT ? PAYMENT_STATUS[order.TrangThaiTT] : "—"}</span>
            </div>
            {order.MaThamChieu ? (
              <div className="summary-row">
                <span>Mã tham chiếu</span>
                <span>{order.MaThamChieu}</span>
              </div>
            ) : null}
            {order.TrangThaiTT === "CHO_XU_LY" ? (
              <form action={confirmPaymentAction}>
                <input type="hidden" name="maDon" value={order.MaDon} />
                <input type="hidden" name="back" value={back} />
                <button className="btn btn-black btn-sm btn-block" type="submit" style={{ marginTop: 10 }}>
                  Xác nhận đã thu tiền
                </button>
              </form>
            ) : null}
          </div>

          <div className="admin-card">
            <h2>Thông tin nhận hàng</h2>
            <p style={{ fontSize: 13, lineHeight: 1.8 }}>
              <b>{order.TenNguoiNhan}</b> · {order.SDTNguoiNhan}
              <br />
              <span className="muted">{order.DiaChiGiao}</span>
              <br />
              {order.TenKhach ? (
                <span className="muted small">
                  Tài khoản: {order.TenKhach} ({order.EmailKhach})
                </span>
              ) : (
                <span className="muted small">Đơn khách vãng lai</span>
              )}
            </p>
          </div>

          {NEXT[order.TrangThai] ? (
            <div className="admin-card">
              <h2>Xử lý đơn</h2>
              {NEXT[order.TrangThai].map((opt) => (
                <form action={updateOrderStatusAction} key={opt.value} style={{ marginBottom: 8 }}>
                  <input type="hidden" name="maDon" value={order.MaDon} />
                  <input type="hidden" name="back" value={back} />
                  <input type="hidden" name="trangThai" value={opt.value} />
                  <button className={opt.value === "DA_HUY" ? "btn btn-outline btn-sm btn-block" : "btn btn-black btn-sm btn-block"} type="submit">
                    {opt.label}
                  </button>
                </form>
              ))}
              <p className="muted small" style={{ marginTop: 8 }}>
                Hoàn thành đơn sẽ chốt tồn kho, cộng điểm và nâng hạng thành viên. Hủy đơn sẽ
                giải phóng hàng giữ và tạo yêu cầu hoàn tiền nếu đã thanh toán.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
