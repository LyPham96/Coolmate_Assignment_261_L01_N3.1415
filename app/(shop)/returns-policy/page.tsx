import Link from "next/link";

export default function ReturnsPolicyPage() {
  return (
    <div className="container" style={{ paddingBottom: 60, maxWidth: 980 }}>
      <section style={{ background: "#1f5fd6", color: "#fff", padding: "34px 20px", marginTop: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 38, fontWeight: 900, color: "#ffee00" }}>Đổi trả miễn phí</h1>
        <p style={{ marginTop: 6 }}>Trong vòng 60 ngày</p>
      </section>

      <section style={{ background: "#1f5fd6", color: "#fff", padding: 26, marginTop: 14 }}>
        <h2 style={{ textAlign: "center", textTransform: "uppercase", fontSize: 17, marginBottom: 18 }}>
          3 bước nhanh chóng để đổi trả
        </h2>
        <div className="product-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {[
            {
              title: "Bước 1",
              body: "Mở đơn hàng đã hoàn thành, chọn sản phẩm và gửi yêu cầu đổi trả. Bạn cần xác thực bằng số điện thoại đặt hàng.",
            },
            {
              title: "Bước 2",
              body: "Nhân viên CSKH xác nhận và hướng dẫn gửi sản phẩm về Coolmate hoặc đổi trực tiếp khi shipper giao hàng mới.",
            },
            {
              title: "Bước 3",
              body: "Sau khi nhận hàng đổi trả, Coolmate gửi sản phẩm mới hoặc hoàn tiền theo phương thức thanh toán ban đầu.",
            },
          ].map((step) => (
            <div key={step.title} style={{ background: "#fff", color: "#222", padding: 18 }}>
              <h3 style={{ fontSize: 14, fontWeight: 800 }}>{step.title}</h3>
              <p style={{ fontSize: 12, color: "#555", marginTop: 8, lineHeight: 1.7 }}>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card-box" style={{ marginTop: 20 }}>
        <h2 style={{ fontSize: 16, textTransform: "uppercase", marginBottom: 12 }}>Điều kiện đổi trả</h2>
        <ul style={{ paddingLeft: 20, lineHeight: 2, color: "#444", fontSize: 13 }}>
          <li>Yêu cầu được tạo trong vòng 60 ngày kể từ lúc đơn hàng chuyển sang “Hoàn thành”.</li>
          <li>Sản phẩm còn tem mác, chưa qua sử dụng, không bị hư hỏng do bảo quản sai cách.</li>
          <li>Tổng số lượng và số tiền đổi trả của một dòng hàng không vượt quá số lượng và thành tiền đã mua.</li>
          <li>Đơn đã thanh toán trước khi bị hủy hợp lệ sẽ tự động tạo yêu cầu hoàn tiền.</li>
          <li>Thời gian xử lý hoàn tiền dự kiến 3 - 7 ngày làm việc sau khi yêu cầu được duyệt.</li>
        </ul>
        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <Link href="/track" className="btn btn-black">
            Tra cứu đơn hàng
          </Link>
          <Link href="/account/orders" className="btn btn-outline">
            Đơn hàng của tôi
          </Link>
        </div>
      </section>
    </div>
  );
}
