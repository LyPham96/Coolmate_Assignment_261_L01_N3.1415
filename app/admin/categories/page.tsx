import { getCategories } from "@/lib/queries";
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from "@/app/actions/admin";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

type Category = {
  MaDM: number;
  TenDM: string;
  MoTa: string | null;
  MaDMCha: number | null;
  SoSanPham: number;
};

function flatten(rows: Category[]): { node: Category; depth: number }[] {
  const children = new Map<number | null, Category[]>();
  for (const row of rows) {
    const key = row.MaDMCha;
    if (!children.has(key)) children.set(key, []);
    children.get(key)!.push(row);
  }
  const result: { node: Category; depth: number }[] = [];
  const walk = (parent: number | null, depth: number) => {
    for (const node of children.get(parent) || []) {
      result.push({ node, depth });
      walk(node.MaDM, depth + 1);
    }
  };
  walk(null, 0);
  return result;
}

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const categories = await getCategories();
  const tree = flatten(categories);

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Danh mục</h1>
          <div className="sub">Cấu trúc cha - con, không cho phép tạo chu trình</div>
        </div>
      </div>

      <Notice error={first(sp.error)} success={first(sp.ok) === "1" ? "Đã cập nhật danh mục." : undefined} />

      <div className="admin-card">
        <h2>Thêm danh mục</h2>
        <form action={createCategoryAction} className="inline-form">
          <div>
            <label className="field-label">Tên danh mục</label>
            <input name="tenDM" required placeholder="Ví dụ: Quần short" />
          </div>
          <div>
            <label className="field-label">Danh mục cha</label>
            <select name="maDMCha" defaultValue="">
              <option value="">— Không có —</option>
              {categories.map((c) => (
                <option value={c.MaDM} key={c.MaDM}>
                  {c.TenDM}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-black" type="submit">
            Thêm
          </button>
        </form>
      </div>

      <div className="admin-card">
        <h2>Cây danh mục ({categories.length})</h2>
        {tree.map(({ node, depth }) => (
          <div
            key={node.MaDM}
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-end",
              padding: "10px 0",
              borderBottom: "1px solid #f0f0f0",
              marginLeft: depth * 28,
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontFamily: "monospace", color: "#999", width: 34 }}>#{node.MaDM}</div>
            <form action={updateCategoryAction} className="inline-form" style={{ flex: 1 }}>
              <input type="hidden" name="maDM" value={node.MaDM} />
              <div>
                <label className="field-label">Tên</label>
                <input name="tenDM" defaultValue={node.TenDM} required />
              </div>
              <div>
                <label className="field-label">Danh mục cha</label>
                <select name="maDMCha" defaultValue={node.MaDMCha ?? ""}>
                  <option value="">— Không có —</option>
                  {categories
                    .filter((c) => c.MaDM !== node.MaDM)
                    .map((c) => (
                      <option value={c.MaDM} key={c.MaDM}>
                        {c.TenDM}
                      </option>
                    ))}
                </select>
              </div>
              <button className="btn btn-sm" type="submit">
                Lưu
              </button>
            </form>
            <div className="muted small" style={{ width: 90 }}>
              {node.SoSanPham} sản phẩm
            </div>
            <form action={deleteCategoryAction}>
              <input type="hidden" name="maDM" value={node.MaDM} />
              <button className="btn-ghost" type="submit">
                Xóa
              </button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
