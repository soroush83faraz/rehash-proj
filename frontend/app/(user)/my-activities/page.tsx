// Legacy route — "فعالیت‌های من" was renamed to "رویدادهای من" (/my-events).
// Kept as a permanent redirect so old links / bookmarks keep working.
import { redirect } from "next/navigation";

export default function MyActivitiesRedirect() {
  redirect("/my-events");
}
