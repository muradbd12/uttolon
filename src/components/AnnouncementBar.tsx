"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, X } from "lucide-react";
import { useSiteSettings } from "@/lib/useSiteSettings";

// Optional strip above the header (e.g. "ভর্তি চলছে — আসন সীমিত"), switched on from Admin → সাইট সেটিংস.
export default function AnnouncementBar() {
  const s = useSiteSettings();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem("uttolon-announcement") === s.announcementText);
    } catch {
      // ignore
    }
  }, [s.announcementText]);

  if (!s.announcementOn || !s.announcementText || dismissed) return null;

  // only http(s) links and on-site paths (/admission) are used — anything else (e.g. javascript:) is ignored
  const isExternal = /^https?:\/\//i.test(s.announcementLink);
  const isInternal = /^\/(?!\/)/.test(s.announcementLink);
  const safeLink = isExternal || isInternal ? s.announcementLink : "";
  const label = s.announcementLinkLabel || "বিস্তারিত";

  return (
    <div className="relative px-10 py-2 text-center text-[13px] text-white sm:text-sm" style={{ background: "linear-gradient(90deg,#14213b,#1d4ed8 55%,#6d28d9)" }}>
      <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <Megaphone size={14} className="shrink-0" />
        <span>{s.announcementText}</span>
        {safeLink &&
          (isExternal ? (
            <a href={safeLink} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">{label} →</a>
          ) : (
            <Link href={safeLink} className="font-semibold underline underline-offset-2">{label} →</Link>
          ))}
      </span>
      <button
        type="button"
        aria-label="বন্ধ করুন"
        onClick={() => {
          try {
            window.sessionStorage.setItem("uttolon-announcement", s.announcementText);
          } catch {
            // ignore
          }
          setDismissed(true);
        }}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-white/15"
      >
        <X size={14} />
      </button>
    </div>
  );
}
