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
          {/* 🌍 Global Page Wrapper */}
          <div
            className="
              min-h-screen
              flex flex-col
              items-center justify-start
              px-6 py-10
            "
          >
            {/* 🔒 Page content container */}
            <div className="w-full max-w-md mx-auto">{children}</div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
