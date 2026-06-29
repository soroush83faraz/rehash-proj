// app/(user)/AddEvent/page.tsx
import { Suspense } from "react";
import AddEventClient from "./AddEventClient";

export default function AddActivityPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-content-muted">Loading…</div>}>
      <AddEventClient />
    </Suspense>
  );
}
