// /map is a legacy alias for the canonical map at "/". Redirect so any
// existing links (back buttons, bookmarks) keep working after the IA cleanup.
import { redirect } from "next/navigation";

export default function MapAliasRedirect() {
  redirect("/");
}
