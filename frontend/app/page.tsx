"use client";
// app/page.tsx
import dynamic from "next/dynamic";

const MapClient = dynamic(() => import("@/components/map/MapClient"), {
  ssr: false,
});

export default function MapPage() {
  return (
    <main
      style={{
        width: "100vw",
        height: "100vh",
        margin: 0,
      }}
    >
      <MapClient />
    </main>
  );
}