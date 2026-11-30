"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from "./siteSettings";

// One small read of siteSettings/main, shared by every component on the page.
// If it can't be read (or nothing is saved yet) the launch defaults are used.
let cache: SiteSettings | null = null;
let inflight: Promise<SiteSettings> | null = null;

async function fetchSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(getFirebaseDb(), "siteSettings", "main"));
    return mergeSettings(snap.exists() ? snap.data() : null);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function clearSiteSettingsCache() {
  cache = null;
  inflight = null;
}

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cache ?? DEFAULT_SETTINGS);

  useEffect(() => {
    let cancelled = false;
    if (cache) {
      setSettings(cache);
      return;
    }
    if (!inflight) {
      inflight = fetchSettings().then((s) => {
        cache = s;
        inflight = null;
        return s;
      });
    }
    inflight.then((s) => {
      if (!cancelled) setSettings(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return settings;
}
