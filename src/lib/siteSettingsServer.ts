import { getAdminDb } from "@/lib/firebase-admin";
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from "./siteSettings";

// Server-side read (for server-rendered pages such as /contact).
export async function getSiteSettingsServer(): Promise<SiteSettings> {
  try {
    const snap = await getAdminDb().collection("siteSettings").doc("main").get();
    return mergeSettings(snap.exists ? snap.data() : null);
  } catch {
    return DEFAULT_SETTINGS;
  }
}
