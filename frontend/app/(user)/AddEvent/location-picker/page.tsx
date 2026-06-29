"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

// Leaflet touches `window` at import, so load the picker client-side only
// (mirrors the main map page). ssr:false prevents the static-prerender crash.
const LocationPickerClient = dynamic(() => import("./LocationPickerClient"), {
  ssr: false,
  loading: () => <div className="h-screen w-screen bg-canvas" />,
});

export default function Page() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-canvas" />}>
      <LocationPickerClient />
    </Suspense>
  );
}
