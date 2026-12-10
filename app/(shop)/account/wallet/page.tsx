import { requireCustomer } from "@/lib/auth";
import { getDiscounts, getWallet } from "@/lib/queries";
import { dateVN, vnd } from "@/lib/format";
import { saveDiscountAction, removeSavedDiscountAction } from "@/app/actions/account";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function condition(d: {
  Loai: string;
  GiaTri: number;
  DonToiThieu: number;
  GiamToiDa: number;
  ChiThanhVien: boolean;
}) {
  return `${d.Loai === "PHAN_TRAM" ? `Giảm ${d.GiaTri}%` : `Giảm ${vnd(d.GiaTri)}`} · Đơn từ ${vnd(
    d.DonToiThieu
  )} · Tối đa ${vnd(d.GiamToiDa)}${d.ChiThanhVien ? " · Mã thành viên" : ""}`;
}

export default async function WalletPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await requireCustomer();
  const [saved, all] = await Promise.all([getWallet(user.MaKH), getDiscounts()]);

  const savedIds = new Set(saved.map((s) => s.MaGG));
  const now = Date.now();
  const available = all.filter(
    (d) => !savedIds.has(d.MaGG) && new Date(d.KetThuc).getTime() >= now && d.SoLuotDaDung < d.LuotToiDa
  );

  return (
    <>
      <Notice error={first(sp.error)} success={first(sp.ok) === "1" ? "Đã lưu mã vào ví ưu đãi." : undefined} />
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>Ví ưu đãi</h2>
        <span className="muted small">{saved.length} mã đã lưu</span>
      </div>

      {saved.length === 0 ? (
        <div className="empty-box" style={{ marginBottom: 22 }}>
          Ví của bạn đang trống. Lưu mã bên dưới để dùng khi thanh toán.
        </div>
      ) : (
        <div style={{ marginBottom: 26 }}>
          {saved.map((d) => (
            <div className="coupon-card" key={d.MaGG}>
              <div>
                <div className="code">{d.Ten}</div>
                <div className="cond">{condition(d)}</div>
                <div className="cond">
                  HSD {dateVN(d.KetThuc)} · Đã dùng {d.SoLuotDaDung}/{d.LuotToiDa}
                </div>
              </div>
              <form action={removeSavedDiscountAction}>
                <input type="hidden" name="maGG" value={d.MaGG} />
                <button className="btn-ghost" type="submit">
                  Bỏ lưu
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 15, textTransform: "uppercase", marginBottom: 12 }}>Mã có thể lưu</h2>
      {available.length === 0 ? (
        <div className="empty-box">Hiện không có mã nào khả dụng để lưu.</div>
      ) : (
        available.map((d) => (
          <div className="coupon-card" key={d.MaGG}>
            <div>
              <div className="code">{d.Ten}</div>
              <div className="cond">{condition(d)}</div>
              <div className="cond">HSD {dateVN(d.KetThuc)}</div>
            </div>
            <form action={saveDiscountAction}>
              <input type="hidden" name="maGG" value={d.MaGG} />
              <button className="btn btn-black btn-sm" type="submit">
                Lưu mã
              </button>
            </form>
          </div>
        ))
      )}

      <div className="card-box" style={{ marginTop: 22 }}>
        <b className="small">Lưu ý về mã thành viên</b>
        <p className="muted small" style={{ marginTop: 6 }}>
          Mã thành viên chỉ áp dụng cho khách hàng đã lưu mã vào ví và chưa sử dụng trước đó.
          Mỗi đơn hàng áp dụng tối đa một mã giảm giá.
        </p>
      </div>
    </>
  );
}
