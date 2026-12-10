import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductDetail } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import { vnd, dateVN } from "@/lib/format";
import { BuyBox } from "@/components/BuyBox";
import { Stars } from "@/components/Stars";
import { toggleWishlistAction } from "@/app/actions/account";
import { PhoneIcon, RefreshIcon, ShieldIcon, TruckIcon } from "@/components/Icons";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const detail = await getProductDetail(Number(id));
  return { title: detail ? `${detail.product.TenSP} - Coolmate` : "Sản phẩm - Coolmate" };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const detail = await getProductDetail(Number(id));
  if (!detail) notFound();

  const { product, images, variants, reviews, related } = detail;
  const user = await getSessionUser();
  const imageIndex = Math.max(0, Math.min(Number(first(sp.anh)) || 0, Math.max(0, images.length - 1)));
  const mainImage = images[imageIndex]?.DuongDan || "/products/polo.jpg";
  const avg = Number(product.DiemDanhGiaTB || 0);

  const noticeSuccess =
    first(sp.added) === "1"
      ? "Đã thêm sản phẩm vào giỏ hàng."
      : first(sp.wish) === "added"
        ? "Đã lưu sản phẩm vào danh sách yêu thích."
        : first(sp.wish) === "removed"
          ? "Đã bỏ sản phẩm khỏi danh sách yêu thích."
          : undefined;

  return (
    <div className="container">
      <div className="breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span>/</span>
        <Link href="/products">Sản phẩm</Link>
        <span>/</span>
        <Link href={`/products?category=${product.MaDM}`}>{product.TenDM}</Link>
        <span>/</span>
        <span>{product.TenSP}</span>
      </div>

      <Notice error={first(sp.error)} success={noticeSuccess} />

      <div className="pdp">
        <div className="gallery">
          <div className="thumbs">
            {images.map((img, i) => (
              <Link
                key={img.MaHinh}
                href={`/products/${product.MaSP}?anh=${i}`}
                className={`thumb ${i === imageIndex ? "active" : ""}`}
                scroll={false}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.DuongDan} alt={`${product.TenSP} ${i + 1}`} />
              </Link>
            ))}
          </div>
          <div className="gallery-main">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mainImage} alt={product.TenSP} />
          </div>
        </div>

        <div className="pdp-info">
          <h1 className="pdp-title">{product.TenSP}</h1>
          <div className="pdp-sub">
            {product.ChatLieu} · Form regular · Đã bán {product.SoLuongDaBan}
          </div>
          <div className="rating-row">
            <Stars value={avg} size={14} />
            <b>{avg.toFixed(1)}</b>
            <span>({product.SoDanhGia} đánh giá)</span>
            <span>·</span>
            <span>Mã SP {product.MaSP}</span>
          </div>

          <BuyBox maSP={product.MaSP} giaNiemYet={Number(product.GiaNiemYet)} variants={variants} />

          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            {user?.MaKH ? (
              <form action={toggleWishlistAction}>
                <input type="hidden" name="maSP" value={product.MaSP} />
                <input type="hidden" name="back" value={`/products/${product.MaSP}`} />
                <button className="btn btn-outline btn-sm" type="submit">
                  ♡ Thêm vào yêu thích
                </button>
              </form>
            ) : (
              <Link href={`/login?next=/products/${product.MaSP}`} className="btn btn-outline btn-sm">
                ♡ Thêm vào yêu thích
              </Link>
            )}
            <Link href="/track" className="btn btn-outline btn-sm">
              Tra cứu đơn hàng
            </Link>
          </div>

          <div className="service-grid">
            <div className="service-item">
              <span className="ico">
                <TruckIcon size={16} />
              </span>
              <div>
                <b>Freeship từ 200K</b>
                <span>Giao nhanh 2-4 ngày</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <RefreshIcon size={16} />
              </span>
              <div>
                <b>Đổi trả 60 ngày</b>
                <span>Miễn phí đổi size</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <ShieldIcon size={16} />
              </span>
              <div>
                <b>Bảo hành đường may</b>
                <span>Đổi mới nếu lỗi</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <PhoneIcon size={16} />
              </span>
              <div>
                <b>Hotline 1900.272737</b>
                <span>Hỗ trợ 8:00 - 22:00</span>
              </div>
            </div>
          </div>

          <div className="accordion">
            <details open>
              <summary>Mô tả sản phẩm</summary>
              <div className="acc-body">{product.MoTa}</div>
            </details>
            <details>
              <summary>Chất liệu &amp; bảo quản</summary>
              <div className="acc-body">
                {product.ChatLieu}. Giặt máy ở nhiệt độ thường, không dùng chất tẩy mạnh,
                phơi nơi thoáng mát để giữ form và màu sắc.
              </div>
            </details>
            <details>
              <summary>Chính sách đổi trả</summary>
              <div className="acc-body">
                Đổi trả miễn phí trong 60 ngày kể từ khi đơn hoàn thành. Sản phẩm còn tem
                mác, chưa qua sử dụng. Xem thêm tại{" "}
                <Link href="/returns-policy" style={{ textDecoration: "underline" }}>
                  chính sách đổi trả
                </Link>
                .
              </div>
            </details>
          </div>
        </div>
      </div>

      <section className="review-section">
        <div className="section-head">
          <div>
            <h2>Đánh giá sản phẩm</h2>
            <div className="sub">Đánh giá từ khách hàng đã mua tại Coolmate</div>
          </div>
        </div>
        <div className="review-summary">
          <div className="review-score">{avg.toFixed(1)}</div>
          <div>
            <Stars value={avg} size={18} />
            <div className="muted small" style={{ marginTop: 4 }}>
              {product.SoDanhGia} đánh giá
            </div>
          </div>
          <div className="muted small" style={{ marginLeft: "auto", maxWidth: 360 }}>
            Đánh giá chỉ được gửi bởi khách hàng đã mua sản phẩm và đơn hàng đã hoàn thành.
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="empty-box">Chưa có đánh giá cho sản phẩm này.</div>
        ) : (
          <div className="review-list">
            {reviews.map((review) => (
              <div className="review-item" key={review.MaDG}>
                <Stars value={Number(review.SoSao)} size={13} />
                <div className="who">{review.TenHienThi}</div>
                <p style={{ marginTop: 6, fontSize: 13, color: "#444" }}>{review.NoiDung}</p>
                <div className="date">{dateVN(review.Ngay)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 ? (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <h2>Có thể bạn cũng thích</h2>
            <Link href={`/products?category=${product.MaDM}`} className="link-all">
              Xem thêm
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <Link href={`/products/${item.MaSP}`} className="pcard" key={item.MaSP}>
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
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
