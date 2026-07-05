import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import Providers from "./providers";
import AppChrome from "@/components/ui/navigation/AppChrome";
import NavigationTracker from "@/components/ui/navigation/NavigationTracker";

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
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="font-sans antialiased min-h-dvh bg-background text-foreground">
        <Providers>
          <NavigationTracker />
          {children}
          <AppChrome />
        </Providers>
      </body>
    </html>
  );
}
