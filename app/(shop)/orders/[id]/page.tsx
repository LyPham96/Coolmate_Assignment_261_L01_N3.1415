import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderDetail } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import { dateTimeVN, vnd } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, RETURN_STATUS, RETURN_TYPE } from "@/lib/constants";
import { cancelOrderAction, submitReviewAction, submitReturnAction } from "@/app/actions/orders";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function digits(value: string): string {
  return value.replace(/\D/g, "");
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const sdt = first(sp.sdt);
  const order = await getOrderDetail(Number(id));
  if (!order) notFound();

  const user = await getSessionUser();
  const isOwner = Boolean(user?.MaKH && order.MaKH && user.MaKH === order.MaKH);
  const isStaff = Boolean(user?.MaNV);
  const phoneMatches = sdt !== "" && digits(order.SDTNguoiNhan) === digits(sdt);
  if (!isOwner && !isStaff && !phoneMatches) notFound();

  const status = ORDER_STATUS[order.TrangThai] || { label: order.TrangThai, tone: "wait" };
  const canCancel = ["CHO_XAC_NHAN", "DANG_CHUAN_BI"].includes(order.TrangThai);
  const isComplete = order.TrangThai === "HOAN_THANH";
  const daysSince = order.HoanThanhLuc
    ? Math.floor((Date.now() - new Date(order.HoanThanhLuc).getTime()) / 86400000)
    : null;
  const canReturn = isComplete && daysSince !== null && daysSince <= 60;

  const steps = [
    { key: "CHO_XAC_NHAN", label: "Chờ xác nhận" },
    { key: "DANG_CHUAN_BI", label: "Đang chuẩn bị" },
    { key: "DANG_GIAO", label: "Đang giao" },
    { key: "HOAN_THANH", label: "Hoàn thành" },
  ];
  const currentIndex = steps.findIndex((s) => s.key === order.TrangThai);

  const success =
    first(sp.new) === "1"
      ? "Đặt hàng thành công! Coolmate sẽ liên hệ xác nhận đơn hàng."
      : first(sp.ok) === "cancelled"
        ? "Đơn hàng đã được hủy."
        : first(sp.ok) === "reviewed"
          ? "Cảm ơn bạn đã gửi đánh giá."
          : first(sp.ok) === "returned"
            ? "Yêu cầu đổi trả đã được gửi."
            : undefined;

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <div className="breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span>/</span>
        {isOwner ? <Link href="/account/orders">Đơn hàng của tôi</Link> : <Link href="/track">Tra cứu đơn hàng</Link>}
        <span>/</span>
        <span>#{order.MaDon}</span>
      </div>

      <Notice error={first(sp.error)} success={success} />

      <div className="order-head-card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h1>Đơn hàng #{order.MaDon}</h1>
            <div className="muted small" style={{ marginTop: 4 }}>
              Đặt lúc {dateTimeVN(order.NgayDat)} · {order.lines.reduce((s, l) => s + l.SoLuong, 0)} sản phẩm
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className={`status-pill ${status.tone}`}>{status.label}</span>
            {isStaff ? (
              <Link href={`/admin/orders/${order.MaDon}`} className="btn btn-sm">
                Quản trị đơn
              </Link>
            ) : null}
          </div>
        </div>

        {order.TrangThai === "DA_HUY" ? (
          <div className="error-box" style={{ marginTop: 18, marginBottom: 0 }}>
            Đơn hàng đã bị hủy. Nếu bạn đã thanh toán trước, yêu cầu hoàn tiền được tạo tự động
            và xử lý bởi bộ phận CSKH.
          </div>
        ) : (
          <div className="timeline">
            {steps.map((step, i) => (
              <div
                key={step.key}
                className={`timeline-step ${i <= currentIndex ? "done" : ""}`}
              >
                {step.label}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="order-grid">
        <div>
          <div className="panel">
            <h2>Sản phẩm</h2>
            {order.lines.map((line) => {
              const reviewed = Number(line.DaDanhGia) > 0;
              const remaining = line.SoLuong - Number(line.DaYeuCau);
              const lineReturnable = canReturn && remaining > 0;
              return (
                <div key={line.STT} style={{ borderBottom: "1px solid var(--line)", paddingBottom: 14, marginBottom: 14 }}>
                  <div className="item-row" style={{ borderBottom: "none" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={line.HinhAnh || "/products/polo.jpg"} alt={line.TenSP} />
                    <div style={{ flex: 1 }}>
                      <Link href={`/products/${line.MaSP}`}>
                        <b>{line.TenSP}</b>
                      </Link>
                      <div className="muted small" style={{ marginTop: 3 }}>
                        {line.MauSac} / {line.KichCo} · SL {line.SoLuong}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        {vnd(Number(line.DonGiaMua))} × {line.SoLuong} ={" "}
                        <b>{vnd(Number(line.DonGiaMua) * line.SoLuong)}</b>
                      </div>
                    </div>
                  </div>

                  {isComplete ? (
                    <div style={{ paddingLeft: 80 }}>
                      {!reviewed ? (
                        <details className="review-form">
                          <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
                            Viết đánh giá sản phẩm
                          </summary>
                          <form action={submitReviewAction}>
                            <input type="hidden" name="maDon" value={order.MaDon} />
                            <input type="hidden" name="stt" value={line.STT} />
                            <input type="hidden" name="sdt" value={sdt} />
                            <div className="star-input">
                              {[5, 4, 3, 2, 1].map((n) => (
                                <Fragment key={n}>
                                  <input
                                    type="radio"
                                    id={`sao-${line.STT}-${n}`}
                                    name="soSao"
                                    value={n}
                                    defaultChecked={n === 5}
                                  />
                                  <label htmlFor={`sao-${line.STT}-${n}`}>★</label>
                                </Fragment>
                              ))}
                            </div>
                            <textarea name="noiDung" placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..." />
                            <button className="btn btn-black btn-sm" type="submit">
                              Gửi đánh giá
                            </button>
                          </form>
                        </details>
                      ) : (
                        <span className="muted small">Bạn đã đánh giá sản phẩm này.</span>
                      )}

                      {lineReturnable ? (
                        <details className="review-form">
                          <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 12 }}>
                            Yêu cầu đổi trả (còn {remaining} sản phẩm)
                          </summary>
                          <form action={submitReturnAction} style={{ marginTop: 8 }}>
                            <input type="hidden" name="maDon" value={order.MaDon} />
                            <input type="hidden" name="stt" value={line.STT} />
                            <input type="hidden" name="sdt" value={sdt} />
                            <div className="inline-form">
                              <select name="loai" defaultValue="DOI_SIZE">
                                {Object.entries(RETURN_TYPE).map(([key, label]) => (
                                  <option value={key} key={key}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                name="soLuong"
                                min={1}
                                max={remaining}
                                defaultValue={1}
                                style={{ width: 80 }}
                              />
                              <input name="lyDo" placeholder="Lý do đổi trả" style={{ minWidth: 220 }} />
                              <button className="btn btn-black btn-sm" type="submit">
                                Gửi yêu cầu
                              </button>
                            </div>
                          </form>
                        </details>
                      ) : !canReturn ? (
                        <span className="muted small">Đã quá thời hạn đổi trả 60 ngày.</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="panel">
            <h2>Thông tin nhận hàng</h2>
            <div style={{ fontSize: 13, lineHeight: 1.8 }}>
              <div>
                <b>{order.TenNguoiNhan}</b> · {order.SDTNguoiNhan}
              </div>
              <div className="muted">{order.DiaChiGiao}</div>
            </div>
          </div>

          {order.returns.length > 0 ? (
            <div className="panel">
              <h2>Yêu cầu đổi trả / hoàn tiền</h2>
              {order.returns.map((r) => (
                <div key={r.MaYC} style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f0", fontSize: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <b>
                      {RETURN_TYPE[r.LoaiYeuCau] || r.LoaiYeuCau} · SL {r.SoLuong}
                    </b>
                    <span className="status-pill wait">{RETURN_STATUS[r.TrangThaiXuLy] || r.TrangThaiXuLy}</span>
                  </div>
                  <div className="muted">{r.LyDo}</div>
                  {r.SoTien > 0 ? <div>Số tiền hoàn: {vnd(r.SoTien)}</div> : null}
                  {r.GhiChuXuLy ? <div className="muted">Ghi chú: {r.GhiChuXuLy}</div> : null}
                  <div className="muted small">{dateTimeVN(r.NgayTao)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <aside>
          <div className="panel">
            <h2>Tóm tắt thanh toán</h2>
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
              <span>Số tiền thanh toán</span>
              <span>{vnd(Number(order.SoTienThanhToan))}</span>
            </div>
          </div>

          <div className="panel">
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
            {order.XacNhanLuc ? (
              <div className="summary-row">
                <span>Xác nhận lúc</span>
                <span>{dateTimeVN(order.XacNhanLuc)}</span>
              </div>
            ) : null}
            {order.HoanThanhLuc ? (
              <div className="summary-row">
                <span>Hoàn thành lúc</span>
                <span>{dateTimeVN(order.HoanThanhLuc)}</span>
              </div>
            ) : null}
          </div>

          {canCancel && (isOwner || phoneMatches) ? (
            <form action={cancelOrderAction} className="panel">
              <h2>Hủy đơn hàng</h2>
              <p className="muted small" style={{ marginBottom: 10 }}>
                Chỉ được hủy khi đơn đang chờ xác nhận hoặc đang chuẩn bị. Hàng giữ trong kho
                sẽ được giải phóng; đơn đã thanh toán sẽ tự tạo yêu cầu hoàn tiền.
              </p>
              <input type="hidden" name="maDon" value={order.MaDon} />
              <input type="hidden" name="sdt" value={sdt} />
              <button className="btn btn-outline btn-sm" type="submit">
                Hủy đơn #{order.MaDon}
              </button>
            </form>
          ) : null}

          <div className="panel">
            <h2>Cần hỗ trợ?</h2>
            <p className="muted small">
              Hotline 1900.272737 · hotro@coolmate.local
              <br />
              Thời gian hỗ trợ 8:00 - 22:00 mỗi ngày.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
