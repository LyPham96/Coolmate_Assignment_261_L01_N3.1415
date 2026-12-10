import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getWishlist } from "@/lib/queries";
import { vnd } from "@/lib/format";
import { Stars } from "@/components/Stars";
import { toggleWishlistAction } from "@/app/actions/account";

export default async function WishlistPage() {
  const user = await requireCustomer();
  const items = await getWishlist(user.MaKH);

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18 }}>Sản phẩm yêu thích</h2>
        <span className="muted small">{items.length} sản phẩm</span>
      </div>

      {items.length === 0 ? (
        <div className="empty-box">
          Bạn chưa lưu sản phẩm nào.
          <div style={{ marginTop: 14 }}>
            <Link href="/products" className="btn btn-black btn-sm">
              Khám phá sản phẩm
            </Link>
          </div>
        </div>
      ) : (
        <div className="product-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {items.map((item) => (
            <div key={item.MaSP}>
              <Link href={`/products/${item.MaSP}`} className="pcard">
                <div className="pcard-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.HinhAnh || "/products/polo.jpg"} alt={item.TenSP} />
                </div>
                <div className="pcard-body">
                  <h3 className="pcard-title">{item.TenSP}</h3>
                  <div className="pcard-price">
                    <span className="price-now">{vnd(item.GiaNiemYet)}</span>
                  </div>
                  <div className="rating-line">
                    <Stars value={Number(item.DiemDanhGiaTB)} />
                    <span>({item.SoDanhGia})</span>
                  </div>
                </div>
              </Link>
              <form action={toggleWishlistAction} style={{ marginTop: 6 }}>
                <input type="hidden" name="maSP" value={item.MaSP} />
                <input type="hidden" name="back" value="/account/wishlist" />
                <button className="btn-ghost" type="submit">
                  Bỏ yêu thích
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
