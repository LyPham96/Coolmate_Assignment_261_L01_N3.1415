import Link from "next/link";
import type { ProductCard as ProductCardType } from "@/lib/queries";
import { vnd } from "@/lib/format";
import { COLOR_HEX } from "@/lib/constants";
import { Stars } from "./Stars";

export function ProductCard({ product }: { product: ProductCardType }) {
  const sale = Number(product.GiaThapNhat);
  const list = Number(product.GiaNiemYet);
  const off = list > sale ? Math.round(((list - sale) / list) * 100) : 0;

  return (
    <Link href={`/products/${product.MaSP}`} className="pcard">
      <div className="pcard-media">
        {off > 0 ? <span className="badge-sale">-{off}%</span> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.HinhAnh || "/products/polo.jpg"}
          alt={product.TenSP}
          loading="lazy"
        />
      </div>
      <div className="pcard-body">
        <div className="dots">
          {product.MauSacs.slice(0, 5).map((color) => (
            <span
              key={color}
              className="dot"
              title={color}
              style={{ background: COLOR_HEX[color] || "#ddd" }}
            />
          ))}
        </div>
        <h3 className="pcard-title">{product.TenSP}</h3>
        <div className="pcard-price">
          <span className="price-now">{vnd(sale)}</span>
          {off > 0 ? (
            <>
              <span className="price-old">{vnd(list)}</span>
              <span className="price-off">-{off}%</span>
            </>
          ) : null}
        </div>
        <div className="rating-line">
          <Stars value={product.DiemDanhGiaTB} />
          <span>({product.SoDanhGia})</span>
          {product.SoLuongDaBan > 0 ? <span>· Đã bán {product.SoLuongDaBan}</span> : null}
        </div>
      </div>
    </Link>
  );
}
