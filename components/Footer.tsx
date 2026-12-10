import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              COOL<span>MATE</span>
            </div>
            <p>
              Coolmate - thương hiệu thời trang nam Việt Nam. Sản phẩm cơ bản, dễ mặc,
              chất lượng tốt và giá hợp lý cho mọi ngày.
            </p>
          </div>
          <div>
            <h4>Về Coolmate</h4>
            <div className="footer-links">
              <Link href="/membership">CoolClub</Link>
              <Link href="/products">Sản phẩm</Link>
              <Link href="/returns-policy">Chính sách đổi trả</Link>
              <Link href="/track">Tra cứu đơn hàng</Link>
            </div>
          </div>
          <div>
            <h4>Hỗ trợ khách hàng</h4>
            <div className="footer-links">
              <span>Hotline: 1900.272737</span>
              <span>Email: hotro@coolmate.local</span>
              <Link href="/track">Kiểm tra đơn hàng</Link>
              <Link href="/account/addresses">Địa chỉ giao hàng</Link>
            </div>
          </div>
          <div>
            <h4>Đăng ký nhận tin</h4>
            <p style={{ color: "#9c9c9c", marginBottom: 0 }}>
              Nhận thông tin ưu đãi và sản phẩm mới từ Coolmate.
            </p>
            <form className="newsletter" action="/products" method="get">
              <input type="email" name="email" placeholder="Email của bạn" aria-label="Email" />
              <button type="submit">Gửi</button>
            </form>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Coolmate Local Demo - CO2013 COOLMATE ASSIGNMENT.</span>
          <span>Made in Vietnam · Giao hàng toàn quốc</span>
        </div>
      </div>
    </footer>
  );
}
