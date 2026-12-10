import Link from "next/link";
import { getCategories } from "@/lib/queries";
import { createProductAction } from "@/app/actions/admin";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const imageOptions = [
  "/products/white-tee.jpg",
  "/products/black-tee.jpg",
  "/products/polo.jpg",
  "/products/model-tee.jpg",
  "/products/jacket.jpg",
  "/products/hoodie.jpg",
  "/products/lifestyle.jpg",
];

export default async function NewProductPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const categories = await getCategories();

  return (
    <>
      <Link href="/admin/products" className="back-link">
        ← Danh sách sản phẩm
      </Link>
      <div className="admin-top">
        <div>
          <h1>Thêm sản phẩm</h1>
          <div className="sub">Sản phẩm được tạo qua thủ tục usp_ThemSanPham</div>
        </div>
      </div>

      <Notice error={first(sp.error)} />

      <form action={createProductAction} className="admin-form">
        <h2 style={{ fontSize: 13, textTransform: "uppercase", marginBottom: 14 }}>Thông tin sản phẩm</h2>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">Mã sản phẩm *</label>
            <input name="maSP" type="number" min={1} required placeholder="6" />
          </div>
          <div className="field">
            <label className="field-label">Danh mục *</label>
            <select name="maDM" required>
              <option value="">Chọn danh mục</option>
              {categories.map((c) => (
                <option value={c.MaDM} key={c.MaDM}>
                  {c.TenDM}
                </option>
              ))}
            </select>
          </div>
          <div className="field full">
            <label className="field-label">Tên sản phẩm *</label>
            <input name="tenSP" required maxLength={120} placeholder="Áo thun nam..." />
          </div>
          <div className="field full">
            <label className="field-label">Mô tả *</label>
            <textarea name="moTa" className="textarea" required maxLength={500} />
          </div>
          <div className="field">
            <label className="field-label">Chất liệu *</label>
            <input name="chatLieu" required maxLength={120} placeholder="Cotton Compact" />
          </div>
          <div className="field">
            <label className="field-label">Giá niêm yết (đồng) *</label>
            <input name="giaNiemYet" type="number" min={1000} step={1000} required placeholder="199000" />
          </div>
          <div className="field full">
            <label className="field-label">Hình ảnh</label>
            <select name="hinhAnh" defaultValue={imageOptions[0]}>
              {imageOptions.map((img) => (
                <option value={img} key={img}>
                  {img}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h2 style={{ fontSize: 13, textTransform: "uppercase", margin: "18px 0 14px" }}>
          Phiên bản đầu tiên (có thể thêm sau)
        </h2>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">SKU</label>
            <input name="sku" placeholder="SP6-M-DEN" />
          </div>
          <div className="field">
            <label className="field-label">Kích cỡ</label>
            <input name="kichCo" placeholder="M" />
          </div>
          <div className="field">
            <label className="field-label">Màu sắc</label>
            <input name="mauSac" placeholder="Đen" />
          </div>
          <div className="field">
            <label className="field-label">Giá bán (≤ giá niêm yết)</label>
            <input name="giaBan" type="number" min={1000} step={1000} placeholder="180000" />
          </div>
          <div className="field">
            <label className="field-label">Số lượng tồn kho</label>
            <input name="soLuong" type="number" min={0} defaultValue={10} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <button className="btn btn-black" type="submit">
            Tạo sản phẩm
          </button>
          <Link href="/admin/products" className="btn btn-outline">
            Hủy
          </Link>
        </div>
      </form>
    </>
  );
}
