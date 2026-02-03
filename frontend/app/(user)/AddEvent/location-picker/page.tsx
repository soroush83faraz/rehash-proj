import { Suspense } from "react";
import LocationPickerClient from "./LocationPickerClient";

export default function Page() {
  return (
    <Suspense fallback={<div />}>
      <LocationPickerClient />
    </Suspense>
  );
}
