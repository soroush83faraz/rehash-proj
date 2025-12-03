import type { Metadata } from "next";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";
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
    <html lang="fa" dir="ltr">
      <body className="antialiased " style={{ fontFamily: "vazirmatn" }}>
        <Providers>
          {/* 🌍 Global Page Wrapper */}
          <div
            className="
              
            "
          >
            {/* 🔒 Page content container */}
            <div className="">{children}</div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
