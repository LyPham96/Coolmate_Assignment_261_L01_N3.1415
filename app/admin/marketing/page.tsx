import Link from "next/link";
import { getDiscounts, getTiers } from "@/lib/queries";
import { dateVN, vnd } from "@/lib/format";
import { createDiscountAction, updateTierAction } from "@/app/actions/admin";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AdminMarketingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = first(sp.tab) || "discounts";
  const [discounts, tiers] = await Promise.all([getDiscounts(), getTiers()]);

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Khuyến mãi &amp; hạng thành viên</h1>
          <div className="sub">Mã giảm giá, giới hạn lượt dùng và tỷ lệ ưu đãi</div>
        </div>
      </div>

      <Notice error={first(sp.error)} success={first(sp.ok) === "1" ? "Đã cập nhật." : undefined} />

      <div className="admin-tabs">
        <Link href="/admin/marketing?tab=discounts" className={tab === "discounts" ? "active" : ""}>
          Mã giảm giá ({discounts.length})
        </Link>
        <Link href="/admin/marketing?tab=tiers" className={tab === "tiers" ? "active" : ""}>
          Hạng thành viên ({tiers.length})
        </Link>
      </div>

      {tab === "tiers" ? (
        <div className="admin-card">
          <h2>Hạng thành viên</h2>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Mã hạng</th>
                  <th>Tên hạng</th>
                  <th>Chi tiêu tối thiểu</th>
                  <th>Tỷ lệ ưu đãi (%)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tiers.map((tier) => (
                  <tr key={tier.MaHang}>
                    <td>{tier.MaHang}</td>
                    <td>{tier.TenHang}</td>
                    <td colSpan={3}>
                      <form action={updateTierAction} className="order-status-form">
                        <input type="hidden" name="maHang" value={tier.MaHang} />
                        <input
                          type="number"
                          name="mucChiTieu"
                          defaultValue={Number(tier.MucChiTieuToiThieu)}
                          min={0}
                          step={100000}
                          style={{ width: 140 }}
                        />
                        <input
                          type="number"
                          name="tyLe"
                          defaultValue={Number(tier.TyLeUuDai)}
                          min={0}
                          max={100}
                          step={0.5}
                          style={{ width: 90 }}
                        />
                        <button className="btn btn-sm" type="submit">
                          Lưu
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>
            Hạng được tự động nâng khi tổng chi tiêu của khách vượt ngưỡng. Tỷ lệ ưu đãi dùng
            để tham chiếu khi tạo ưu đãi thành viên.
          </p>
        </div>
      ) : (
        <>
          <form action={createDiscountAction} className="admin-form">
            <h2 style={{ fontSize: 13, textTransform: "uppercase", marginBottom: 14 }}>Tạo mã giảm giá</h2>
            <div className="form-grid">
              <div className="field">
                <label className="field-label">Mã *</label>
                <input name="ten" required placeholder="SALE100K" style={{ textTransform: "uppercase" }} />
              </div>
              <div className="field">
                <label className="field-label">Loại *</label>
                <select name="loai" defaultValue="PHAN_TRAM">
                  <option value="PHAN_TRAM">Phần trăm</option>
                  <option value="SO_TIEN">Số tiền</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Giá trị *</label>
                <input name="giaTri" type="number" min={1} required placeholder="10" />
              </div>
              <div className="field">
                <label className="field-label">Giảm tối đa *</label>
                <input name="giamToiDa" type="number" min={1} required placeholder="50000" />
              </div>
              <div className="field">
                <label className="field-label">Đơn tối thiểu</label>
                <input name="donToiThieu" type="number" min={0} defaultValue={0} />
              </div>
              <div className="field">
                <label className="field-label">Lượt tối đa *</label>
                <input name="luotToiDa" type="number" min={1} defaultValue={50} />
              </div>
              <div className="field">
                <label className="field-label">Bắt đầu *</label>
                <input name="batDau" type="datetime-local" required defaultValue="2026-12-01T00:00" />
              </div>
              <div className="field">
                <label className="field-label">Kết thúc *</label>
                <input name="ketThuc" type="datetime-local" required defaultValue="2026-12-31T23:59" />
              </div>
              <label className="checkbox-row full" style={{ margin: "4px 0 14px" }}>
                <input type="checkbox" name="chiThanhVien" style={{ width: "auto" }} />
                Chỉ dành cho thành viên đã lưu mã
              </label>
            </div>
            <button className="btn btn-black" type="submit">
              Tạo mã
            </button>
          </form>

          <div className="table-wrap" style={{ background: "#fff" }}>
            <table className="data">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Loại</th>
                  <th style={{ textAlign: "right" }}>Giá trị</th>
                  <th style={{ textAlign: "right" }}>Đơn tối thiểu</th>
                  <th style={{ textAlign: "right" }}>Giảm tối đa</th>
                  <th>Hiệu lực</th>
                  <th style={{ textAlign: "right" }}>Lượt dùng</th>
                  <th>Thành viên</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {discounts.map((d) => {
                  const active = new Date(d.BatDau).getTime() <= Date.now() && new Date(d.KetThuc).getTime() >= Date.now();
                  return (
                    <tr key={d.MaGG}>
                      <td>
                        <b>{d.Ten}</b>
                        <div className="muted small">#{d.MaGG}</div>
                      </td>
                      <td>{d.Loai === "PHAN_TRAM" ? "Phần trăm" : "Số tiền"}</td>
                      <td style={{ textAlign: "right" }}>{d.Loai === "PHAN_TRAM" ? `${d.GiaTri}%` : vnd(d.GiaTri)}</td>
                      <td style={{ textAlign: "right" }}>{vnd(d.DonToiThieu)}</td>
                      <td style={{ textAlign: "right" }}>{vnd(d.GiamToiDa)}</td>
                      <td>
                        {dateVN(d.BatDau)} - {dateVN(d.KetThuc)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {d.SoLuotDaDung}/{d.LuotToiDa}
                      </td>
                      <td>{d.ChiThanhVien ? "Có" : "Không"}</td>
                      <td>
                        <span className={`status-pill ${active && d.SoLuotDaDung < d.LuotToiDa ? "done" : "cancel"}`}>
                          {active ? (d.SoLuotDaDung < d.LuotToiDa ? "Khả dụng" : "Hết lượt") : "Hết hạn"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
