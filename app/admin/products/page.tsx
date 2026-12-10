import Link from "next/link";
import { getAdminProducts } from "@/lib/queries";
import { vnd } from "@/lib/format";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const messages: Record<string, string> = {
  created: "Đã thêm sản phẩm mới.",
  deleted: "Đã xóa sản phẩm.",
};

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const products = await getAdminProducts();

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Sản phẩm &amp; tồn kho</h1>
          <div className="sub">{products.length} sản phẩm trong hệ thống</div>
        </div>
        <Link href="/admin/products/new" className="btn btn-black btn-sm">
          + Thêm sản phẩm
        </Link>
      </div>

      <Notice error={first(sp.error)} success={messages[first(sp.ok)]} />

      <div className="table-wrap" style={{ background: "#fff" }}>
        <table className="data">
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Danh mục</th>
              <th style={{ textAlign: "right" }}>Giá niêm yết</th>
              <th style={{ textAlign: "right" }}>Phiên bản</th>
              <th style={{ textAlign: "right" }}>Khả dụng</th>
              <th style={{ textAlign: "right" }}>Đã bán</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.MaSP}>
                <td>
                  <div className="table-prod">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.HinhAnh || "/products/polo.jpg"} alt={p.TenSP} />
                    <div>
                      <b>{p.TenSP}</b>
                      <div className="muted small">#{p.MaSP}</div>
                    </div>
                  </div>
                </td>
                <td>{p.TenDM}</td>
                <td style={{ textAlign: "right" }}>{vnd(p.GiaNiemYet)}</td>
                <td style={{ textAlign: "right" }}>{p.SoPhienBan}</td>
                <td style={{ textAlign: "right" }}>{p.KhaDung}</td>
                <td style={{ textAlign: "right" }}>{p.SoLuongDaBan}</td>
                <td>
                  <span className={`status-pill ${p.TrangThai === "DANG_BAN" ? "done" : "cancel"}`}>
                    {p.TrangThai === "DANG_BAN" ? "Đang bán" : "Ngừng bán"}
                  </span>
                </td>
                <td>
                  <Link href={`/admin/products/${p.MaSP}`} className="btn btn-sm">
                    Sửa
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
