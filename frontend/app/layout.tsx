import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Rehash",
  description: "Rehash application",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased" style={{ fontFamily: "vazirmatn" }}>
        <Providers>
          <div className="min-h-screen max-w-md mx-auto p-4">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
