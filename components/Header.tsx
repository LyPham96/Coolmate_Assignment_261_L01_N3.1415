import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { BagIcon, SearchIcon, UserIcon } from "./Icons";

export async function Header() {
  const [user, cartCount] = await Promise.all([getSessionUser(), getCartCount()]);

  return (
    <>
      <div className="announce-top">
        <div className="container inner">
          <Link href="/" className="mini-brand">
            COOL<span>MATE</span>
          </Link>
          <div className="top-links">
            <Link href="/products">C24</Link>
            <Link href="/products">BARISING</Link>
            <Link href="/products">COOLPRINT</Link>
          </div>
          <div className="top-links">
            <Link href="/membership">
              Tham gia CoolClub <span className="star">★</span>
            </Link>
            <Link href="/membership">Blog</Link>
            <Link href="/membership">Về Coolmate</Link>
          </div>
        </div>
      </div>

      <div className="promo-bar">
        Super Sale - Giảm đến 50% <Link href="/products?sort=price_asc">Mua ngay →</Link>
      </div>

      <header className="main-header">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label="Coolmate">
            COOL
            <span>MATE</span>
          </Link>

          <nav className="main-nav">
            <Link href="/products?sort=bestseller" className="sale-link">
              SALE
            </Link>
            <Link href="/products">SẢN PHẨM</Link>
            <Link href="/products?category=1">ÁO THUN</Link>
            <Link href="/products?category=2">ÁO POLO</Link>
            <Link href="/products?category=3">ÁO KHOÁC</Link>
            <Link href="/products?category=4">HOODIE</Link>
          </nav>

          <form className="header-search" action="/products" method="get">
            <SearchIcon size={15} />
            <input name="q" placeholder="Tìm kiếm sản phẩm..." aria-label="Tìm kiếm" />
          </form>

          <div className="header-actions">
            {user?.MaNV ? (
              <Link href="/admin" className="icon-link">
                Quản trị
              </Link>
            ) : null}
            <Link href={user ? "/account" : "/login"} className="icon-link">
              <UserIcon size={17} />
              <span>{user ? user.HoTen.split(" ").slice(-1)[0] : "Đăng nhập"}</span>
            </Link>
            <Link href="/cart" className="icon-link">
              <BagIcon size={17} />
              <span>Giỏ hàng</span>
              {cartCount > 0 ? <span className="cart-badge">{cartCount}</span> : null}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
