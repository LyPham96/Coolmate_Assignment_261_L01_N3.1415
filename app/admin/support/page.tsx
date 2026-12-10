import Link from "next/link";
import { getAdminReviews, getAdminReturns } from "@/lib/queries";
import { dateTimeVN, vnd } from "@/lib/format";
import { RETURN_STATUS, RETURN_TYPE } from "@/lib/constants";
import { updateReviewStatusAction, resolveReturnAction } from "@/app/actions/admin";
import { Stars } from "@/components/Stars";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = first(sp.tab) || "reviews";
  const [reviews, returns] = await Promise.all([getAdminReviews(), getAdminReturns()]);

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Đánh giá &amp; đổi trả</h1>
          <div className="sub">Xử lý hậu mãi theo chính sách 60 ngày</div>
        </div>
      </div>

      <Notice error={first(sp.error)} success={first(sp.ok) === "1" ? "Đã cập nhật." : undefined} />

      <div className="admin-tabs">
        <Link href="/admin/support?tab=reviews" className={tab === "reviews" ? "active" : ""}>
          Đánh giá ({reviews.length})
        </Link>
        <Link href="/admin/support?tab=returns" className={tab === "returns" ? "active" : ""}>
          Đổi trả ({returns.length})
        </Link>
      </div>

      {tab === "returns" ? (
        <div className="table-wrap" style={{ background: "#fff" }}>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Đơn / SP</th>
                <th>Loại</th>
                <th>SL</th>
                <th style={{ textAlign: "right" }}>Số tiền</th>
                <th>Lý do</th>
                <th>Trạng thái</th>
                <th style={{ minWidth: 260 }}>Xử lý</th>
              </tr>
            </thead>
            <tbody>
              {returns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">
                    Không có yêu cầu đổi trả.
                  </td>
                </tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.MaYC}>
                    <td>{r.MaYC}</td>
                    <td>
                      <Link href={`/admin/orders/${r.MaDon}`} style={{ textDecoration: "underline" }}>
                        #{r.MaDon}
                      </Link>
                      <div className="muted small">{r.TenSP}</div>
                    </td>
                    <td>{RETURN_TYPE[r.LoaiYeuCau] || r.LoaiYeuCau}</td>
                    <td>{r.SoLuong}</td>
                    <td style={{ textAlign: "right" }}>{vnd(r.SoTien)}</td>
                    <td style={{ maxWidth: 180 }}>{r.LyDo}</td>
                    <td>{RETURN_STATUS[r.TrangThaiXuLy] || r.TrangThaiXuLy}</td>
                    <td>
                      <form action={resolveReturnAction} className="order-status-form">
                        <input type="hidden" name="maYC" value={r.MaYC} />
                        <select name="trangThai" defaultValue={r.TrangThaiXuLy === "CHO_XU_LY" ? "DA_DUYET" : r.TrangThaiXuLy}>
                          <option value="DA_DUYET">Duyệt</option>
                          <option value="TU_CHOI">Từ chối</option>
                          <option value="HOAN_TAT">Hoàn tất</option>
                        </select>
                        <input name="ghiChu" defaultValue={r.GhiChuXuLy || ""} placeholder="Ghi chú" style={{ width: 120 }} />
                        <button className="btn btn-sm" type="submit">
                          Lưu
                        </button>
                      </form>
                      {r.TenNV ? <div className="muted small">NV: {r.TenNV}</div> : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap" style={{ background: "#fff" }}>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Đơn / SP</th>
                <th>Người đánh giá</th>
                <th>Điểm</th>
                <th>Nội dung</th>
                <th>Ngày</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">
                    Chưa có đánh giá.
                  </td>
                </tr>
              ) : (
                reviews.map((r) => (
                  <tr key={r.MaDG}>
                    <td>{r.MaDG}</td>
                    <td>
                      <Link href={`/admin/orders/${r.MaDon}`} style={{ textDecoration: "underline" }}>
                        #{r.MaDon}
                      </Link>
                      <div className="muted small">{r.TenSP}</div>
                    </td>
                    <td>{r.TenHienThi}</td>
                    <td>
                      <Stars value={Number(r.SoSao)} size={12} />
                    </td>
                    <td style={{ maxWidth: 320 }}>{r.NoiDung}</td>
                    <td>{dateTimeVN(r.Ngay)}</td>
                    <td>{r.TrangThai === "HIEN_THI" ? "Hiển thị" : "Đang ẩn"}</td>
                    <td>
                      <form action={updateReviewStatusAction}>
                        <input type="hidden" name="maDG" value={r.MaDG} />
                        <input type="hidden" name="trangThai" value={r.TrangThai === "HIEN_THI" ? "AN" : "HIEN_THI"} />
                        <button className="btn btn-sm" type="submit">
                          {r.TrangThai === "HIEN_THI" ? "Ẩn" : "Hiện"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
