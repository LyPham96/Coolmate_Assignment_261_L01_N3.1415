import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coolmate - Mặc đẹp mỗi ngày",
  description:
    "Cửa hàng thời trang nam Coolmate: áo thun, polo, áo khoác, hoodie. Giao hàng toàn quốc, đổi trả 60 ngày.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
