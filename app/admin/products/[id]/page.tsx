import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getProductPlain, getVariantsOfProduct } from "@/lib/queries";
import { updateProductAction, addVariantAction, updateStockAction, deleteProductAction } from "@/app/actions/admin";
import { vnd } from "@/lib/format";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const messages: Record<string, string> = {
  updated: "Đã cập nhật sản phẩm.",
  variant: "Đã thêm phiên bản sản phẩm.",
  stock: "Đã cập nhật tồn kho.",
};

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const maSP = Number(id);
  const [product, variants, categories] = await Promise.all([
    getProductPlain(maSP),
    getVariantsOfProduct(maSP),
    getCategories(),
  ]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/products" className="back-link">
        ← Danh sách sản phẩm
      </Link>
      <div className="admin-top">
        <div>
          <h1>Sửa sản phẩm #{product.MaSP}</h1>
          <div className="sub">{product.TenSP}</div>
        </div>
        <Link href={`/products/${product.MaSP}`} className="btn btn-sm" target="_blank">
          Xem trên cửa hàng ↗
        </Link>
      </div>

      <Notice error={first(sp.error)} success={messages[first(sp.ok)]} />

      <form action={updateProductAction} className="admin-form">
        <input type="hidden" name="maSP" value={product.MaSP} />
        <h2 style={{ fontSize: 13, textTransform: "uppercase", marginBottom: 14 }}>Thông tin sản phẩm</h2>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">Danh mục</label>
            <select name="maDM" defaultValue={product.MaDM}>
              {categories.map((c) => (
                <option value={c.MaDM} key={c.MaDM}>
                  {c.TenDM}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label">Trạng thái kinh doanh</label>
            <select name="trangThai" defaultValue={product.TrangThai}>
              <option value="DANG_BAN">Đang bán</option>
              <option value="NGUNG_BAN">Ngừng bán</option>
            </select>
          </div>
          <div className="field full">
            <label className="field-label">Tên sản phẩm</label>
            <input name="tenSP" defaultValue={product.TenSP} required maxLength={120} />
          </div>
          <div className="field full">
            <label className="field-label">Mô tả</label>
            <textarea name="moTa" className="textarea" defaultValue={product.MoTa || ""} required maxLength={500} />
          </div>
          <div className="field">
            <label className="field-label">Chất liệu</label>
            <input name="chatLieu" defaultValue={product.ChatLieu || ""} required maxLength={120} />
          </div>
          <div className="field">
            <label className="field-label">Giá niêm yết (đồng)</label>
            <input name="giaNiemYet" type="number" defaultValue={Number(product.GiaNiemYet)} min={1000} step={1000} required />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <button className="btn btn-black" type="submit">
            Lưu thay đổi
          </button>
          <Link href="/admin/products" className="btn btn-outline">
            Hủy
          </Link>
        </div>
      </form>

      <div className="admin-card">
        <h2>Phiên bản &amp; tồn kho</h2>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>STT</th>
                <th>SKU</th>
                <th>Màu / Size</th>
                <th style={{ textAlign: "right" }}>Giá bán</th>
                <th style={{ textAlign: "right" }}>Hiện có</th>
                <th style={{ textAlign: "right" }}>Đang giữ</th>
                <th>Cập nhật tồn kho</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.STT}>
                  <td>{v.STT}</td>
                  <td>{v.SKU}</td>
                  <td>
                    {v.MauSac} / {v.KichCo}
                  </td>
                  <td style={{ textAlign: "right" }}>{vnd(v.GiaBan)}</td>
                  <td style={{ textAlign: "right" }}>{v.SoLuongHienCo}</td>
                  <td style={{ textAlign: "right" }}>{v.SoLuongDangGiu}</td>
                  <td>
                    <form action={updateStockAction} className="order-status-form">
                      <input type="hidden" name="maSP" value={v.MaSP} />
                      <input type="hidden" name="stt" value={v.STT} />
                      <input
                        type="number"
                        name="soLuongHienCo"
                        defaultValue={v.SoLuongHienCo}
                        min={v.SoLuongDangGiu}
                        style={{ width: 80 }}
                        aria-label="Số lượng hiện có"
                      />
                      <input
                        type="number"
                        name="nguongCanhBao"
                        defaultValue={5}
                        min={0}
                        style={{ width: 70 }}
                        aria-label="Ngưỡng cảnh báo"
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
      </div>

      <form action={addVariantAction} className="admin-form">
        <input type="hidden" name="maSP" value={product.MaSP} />
        <h2 style={{ fontSize: 13, textTransform: "uppercase", marginBottom: 14 }}>Thêm phiên bản</h2>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">SKU</label>
            <input name="sku" required placeholder={`SP${product.MaSP}-XL-TRANG`} />
          </div>
          <div className="field">
            <label className="field-label">Kích cỡ</label>
            <input name="kichCo" required placeholder="XL" />
          </div>
          <div className="field">
            <label className="field-label">Màu sắc</label>
            <input name="mauSac" required placeholder="Trắng" />
          </div>
          <div className="field">
            <label className="field-label">Giá bán (≤ {vnd(product.GiaNiemYet)})</label>
            <input name="giaBan" type="number" required min={1000} max={Number(product.GiaNiemYet)} step={1000} />
          </div>
          <div className="field">
            <label className="field-label">Số lượng ban đầu</label>
            <input name="soLuong" type="number" min={0} defaultValue={10} />
          </div>
        </div>
        <button className="btn btn-black" type="submit">
          Thêm phiên bản
        </button>
      </form>

      <form action={deleteProductAction} className="admin-card">
        <input type="hidden" name="maSP" value={product.MaSP} />
        <h2>Xóa sản phẩm</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Thủ tục xóa sẽ từ chối nếu sản phẩm còn phiên bản hoặc hình ảnh. Khi đó hãy chuyển
          sang trạng thái “Ngừng bán”.
        </p>
        <button className="btn btn-outline btn-sm" type="submit">
          Xóa sản phẩm #{product.MaSP}
        </button>
      </form>
    </>
  );
}
