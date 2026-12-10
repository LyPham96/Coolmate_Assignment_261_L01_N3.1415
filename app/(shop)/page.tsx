import Link from "next/link";
import { getCategories, getProducts } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";
import { PhoneIcon, RefreshIcon, ShieldIcon, TruckIcon } from "@/components/Icons";

export default async function HomePage() {
  const [products, categories] = await Promise.all([getProducts({ sort: "bestseller" }), getCategories()]);

  return (
    <>
      <section className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/products/lifestyle.jpg" alt="Coolmate Essentials" />
        <div className="hero-content">
          <div className="container">
            <div className="eyebrow">Bộ sưu tập mới · 2026</div>
            <h1>
              Mặc đẹp
              <br />
              mỗi ngày
            </h1>
            <p>
              Trang phục cơ bản, chất liệu thoáng mát, form chuẩn cho mọi hoạt động.
              Đơn giản để mặc, thoải mái để sống.
            </p>
            <Link href="/products" className="btn">
              Mua ngay
            </Link>
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Mua sắm theo danh mục</h2>
              <div className="sub">Chọn nhanh món đồ bạn cần</div>
            </div>
            <Link href="/products" className="link-all">
              Xem tất cả
            </Link>
          </div>
          <div className="cat-grid">
            {categories.slice(0, 5).map((c, i) => (
              <Link href={`/products?category=${c.MaDM}`} className="cat-card" key={c.MaDM}>
                <span className="num">0{i + 1}</span>
                <div>
                  <h3>{c.TenDM}</h3>
                  <span>{c.SoSanPham} sản phẩm</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Sản phẩm nổi bật</h2>
              <div className="sub">Được khách hàng Coolmate lựa chọn nhiều nhất</div>
            </div>
            <Link href="/products" className="link-all">
              Xem tất cả
            </Link>
          </div>
          <div className="product-grid cols-5">
            {products.slice(0, 5).map((p) => (
              <ProductCard product={p} key={p.MaSP} />
            ))}
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="club-banner">
            <div>
              <div className="eyebrow" style={{ color: "#f26522" }}>
                CoolClub
              </div>
              <h2>
                Thành viên <span>CoolClub</span>
              </h2>
              <p>
                Tích điểm mỗi lần mua sắm, nhận CoolCash hoàn lại và nhiều quyền lợi
                riêng theo hạng thành viên Đồng, Bạc, Vàng, Kim Cương.
              </p>
              <div className="club-perks">
                <span className="club-perk">Voucher độc quyền</span>
                <span className="club-perk">Hoàn tiền CoolCash</span>
                <span className="club-perk">Ưu đãi sinh nhật</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <Link href="/membership" className="btn btn-orange">
                Tham gia ngay
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section tight" style={{ paddingBottom: 50 }}>
        <div className="container">
          <div className="service-row">
            <div className="service-item">
              <span className="ico">
                <TruckIcon />
              </span>
              <div>
                <b>Freeship đơn từ 200K</b>
                <span>Giao hàng toàn quốc 2-4 ngày</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <RefreshIcon />
              </span>
              <div>
                <b>Đổi trả 60 ngày</b>
                <span>Đổi size, đổi màu miễn phí</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <ShieldIcon />
              </span>
              <div>
                <b>Bảo hành đường may</b>
                <span>Cam kết chất lượng sản phẩm</span>
              </div>
            </div>
            <div className="service-item">
              <span className="ico">
                <PhoneIcon />
              </span>
              <div>
                <b>Hotline 1900.272737</b>
                <span>Hỗ trợ 8:00 - 22:00 mỗi ngày</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
