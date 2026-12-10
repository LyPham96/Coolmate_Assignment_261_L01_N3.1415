import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, getFilterOptions, getProducts } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";
import { COLOR_HEX } from "@/lib/constants";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Sản phẩm - Coolmate" };

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = first(sp.q);
  const category = Number(first(sp.category)) || 0;
  const size = first(sp.size);
  const color = first(sp.color);
  const material = first(sp.material);
  const priceFrom = Number(first(sp.priceFrom)) || 0;
  const priceTo = Number(first(sp.priceTo)) || 0;
  const sort = first(sp.sort) || "featured";

  const [categories, options, products] = await Promise.all([
    getCategories(),
    getFilterOptions(),
    getProducts({
      q: q || undefined,
      category: category || undefined,
      size: size || undefined,
      color: color || undefined,
      material: material || undefined,
      priceFrom: priceFrom || undefined,
      priceTo: priceTo || undefined,
      sort,
    }),
  ]);

  const currentCategory = categories.find((c) => c.MaDM === category);
  const title = q ? `Kết quả cho "${q}"` : currentCategory ? currentCategory.TenDM : "Tất cả sản phẩm";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", String(category));
  if (size) params.set("size", size);
  if (color) params.set("color", color);
  if (material) params.set("material", material);
  if (priceFrom) params.set("priceFrom", String(priceFrom));
  if (priceTo) params.set("priceTo", String(priceTo));

  const href = (overrides: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(overrides)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    return `/products${query ? `?${query}` : ""}`;
  };

  const priceRanges = [
    { label: "Dưới 200.000đ", from: "", to: "200000" },
    { label: "200.000đ - 300.000đ", from: "200000", to: "300000" },
    { label: "300.000đ - 500.000đ", from: "300000", to: "500000" },
    { label: "Trên 500.000đ", from: "500000", to: "" },
  ];

  return (
    <>
      <div className="container">
        <div className="breadcrumb">
          <Link href="/">Trang chủ</Link>
          <span>/</span>
          <span>Sản phẩm</span>
          {currentCategory ? (
            <>
              <span>/</span>
              <span>{currentCategory.TenDM}</span>
            </>
          ) : null}
        </div>
        <div className="page-head" style={{ paddingTop: 0 }}>
          <h1>{title}</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {products.length} sản phẩm
          </p>
        </div>
      </div>

      <div className="container">
        <Notice error={first(sp.error)} />
        <div className="listing" style={{ paddingTop: 22 }}>
          <aside className="filters">
            <h3>Danh mục</h3>
            <div className="filter-list">
              <Link href={href({ category: null })} className={!category ? "active" : ""}>
                Tất cả sản phẩm
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.MaDM}
                  href={href({ category: String(c.MaDM) })}
                  className={category === c.MaDM ? "active" : ""}
                >
                  {c.TenDM} ({c.SoSanPham})
                </Link>
              ))}
            </div>

            <h3>Kích cỡ</h3>
            <div className="chip-row">
              {options.sizes.map((s) => (
                <Link key={s} href={href({ size: size === s ? null : s })} className={`chip ${size === s ? "active" : ""}`}>
                  {s}
                </Link>
              ))}
            </div>

            <h3>Màu sắc</h3>
            <div className="swatch-row">
              {options.colors.map((c) => (
                <Link
                  key={c}
                  href={href({ color: color === c ? null : c })}
                  className={`swatch ${color === c ? "active" : ""}`}
                  style={{ background: COLOR_HEX[c] || "#ddd" }}
                  title={c}
                />
              ))}
            </div>

            <h3>Chất liệu</h3>
            <div className="filter-list">
              {options.materials.map((m) => (
                <Link
                  key={m}
                  href={href({ material: material === m ? null : m })}
                  className={material === m ? "active" : ""}
                >
                  {m}
                </Link>
              ))}
            </div>

            <h3>Khoảng giá</h3>
            <div className="filter-list">
              {priceRanges.map((r) => {
                const active = String(priceFrom) === r.from && String(priceTo) === r.to;
                return (
                  <Link
                    key={r.label}
                    href={href({ priceFrom: r.from || null, priceTo: r.to || null })}
                    className={active ? "active" : ""}
                  >
                    {r.label}
                  </Link>
                );
              })}
            </div>

            <h3>Lọc</h3>
            {(q || category || size || color || material || priceFrom || priceTo) && (
              <Link href="/products" className="btn btn-outline btn-sm btn-block">
                Xóa bộ lọc
              </Link>
            )}
          </aside>

          <section>
            <div className="listing-head">
              <span className="result-count">
                Hiển thị {products.length} sản phẩm
                {color ? ` · Màu ${color}` : ""}
                {size ? ` · Size ${size}` : ""}
                {material ? ` · ${material}` : ""}
              </span>
              <form method="get" action="/products" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                {q ? <input type="hidden" name="q" value={q} /> : null}
                {category ? <input type="hidden" name="category" value={category} /> : null}
                {size ? <input type="hidden" name="size" value={size} /> : null}
                {color ? <input type="hidden" name="color" value={color} /> : null}
                {material ? <input type="hidden" name="material" value={material} /> : null}
                {priceFrom ? <input type="hidden" name="priceFrom" value={priceFrom} /> : null}
                {priceTo ? <input type="hidden" name="priceTo" value={priceTo} /> : null}
                <select name="sort" defaultValue={sort} className="sort-select">
                  <option value="featured">Nổi bật</option>
                  <option value="bestseller">Bán chạy</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                </select>
                <button className="btn btn-sm" type="submit">
                  Sắp xếp
                </button>
              </form>
            </div>

            {products.length === 0 ? (
              <div className="empty-box">
                Không tìm thấy sản phẩm phù hợp.
                <div style={{ marginTop: 14 }}>
                  <Link href="/products" className="btn btn-sm">
                    Xem tất cả sản phẩm
                  </Link>
                </div>
              </div>
            ) : (
              <div className="product-grid">
                {products.map((p) => (
                  <ProductCard product={p} key={p.MaSP} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
