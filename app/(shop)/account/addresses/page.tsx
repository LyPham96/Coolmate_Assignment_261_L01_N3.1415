import { requireCustomer } from "@/lib/auth";
import { getAddresses } from "@/lib/queries";
import { addAddressAction, deleteAddressAction, setDefaultAddressAction } from "@/app/actions/auth";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AddressesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await requireCustomer();
  const addresses = await getAddresses(user.MaKH);

  return (
    <>
      <Notice
        error={first(sp.error)}
        success={first(sp.ok) === "1" ? "Đã lưu địa chỉ giao hàng." : undefined}
      />
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>Địa chỉ giao hàng</h2>
        <span className="muted small">{addresses.length} địa chỉ</span>
      </div>

      <div className="address-grid">
        {addresses.map((address) => (
          <div key={address.MaDiaChi} className={`address-card ${address.MacDinh ? "default" : ""}`}>
            <div>
              <b>{address.TenNguoiNhan}</b>
              {address.MacDinh ? <span className="tag">Mặc định</span> : null}
            </div>
            <p>
              {address.SDT}
              <br />
              {address.DiaChiChiTiet}
            </p>
            <div className="address-actions">
              {!address.MacDinh ? (
                <form action={setDefaultAddressAction}>
                  <input type="hidden" name="maDiaChi" value={address.MaDiaChi} />
                  <button className="btn-ghost" type="submit">
                    Đặt làm mặc định
                  </button>
                </form>
              ) : null}
              <form action={deleteAddressAction}>
                <input type="hidden" name="maDiaChi" value={address.MaDiaChi} />
                <button className="btn-ghost" type="submit">
                  Xóa
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      <div className="card-box">
        <h2 style={{ fontSize: 14, textTransform: "uppercase", marginBottom: 16 }}>Thêm địa chỉ mới</h2>
        <form action={addAddressAction}>
          <div className="form-row">
            <div className="field">
              <label className="field-label">Tên người nhận *</label>
              <input name="tenNguoiNhan" required defaultValue={user.HoTen} />
            </div>
            <div className="field">
              <label className="field-label">Số điện thoại *</label>
              <input name="sdt" required />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Địa chỉ chi tiết *</label>
            <input name="diaChi" required placeholder="Số nhà, đường, phường, quận, tỉnh/thành phố" />
          </div>
          <label className="checkbox-row" style={{ marginBottom: 14 }}>
            <input type="checkbox" name="macDinh" style={{ width: "auto" }} />
            Đặt làm địa chỉ mặc định
          </label>
          <button className="btn btn-black" type="submit">
            Lưu địa chỉ
          </button>
        </form>
      </div>
    </>
  );
}
