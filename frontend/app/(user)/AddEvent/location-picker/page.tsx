import { Suspense } from "react";
import LocationPickerClient from "./LocationPickerClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="w-screen h-screen bg-canvas" />}>
      <LocationPickerClient />
    </Suspense>
  );
}
