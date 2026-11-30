"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { AlertCircle, Loader2, Search, ScrollText } from "lucide-react";
import { getFirebaseDb } from "@/lib/firebase";
import { AUDIT_AREAS, type AuditArea } from "@/lib/audit";
import { PALETTE } from "@/lib/dashboardColors";

type Entry = { id: string; area: AuditArea; action: string; actor: string; ms: number };

const AREA_KEYS = Object.keys(AUDIT_AREAS) as AuditArea[];

export default function AdminAuditLog() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState(false);
  const [area, setArea] = useState<"" | AuditArea>("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(query(collection(getFirebaseDb(), "auditLogs"), orderBy("createdAt", "desc"), limit(400)));
        setEntries(
          snap.docs.map((d) => {
            const x = d.data();
            const a = x.area as string;
            return {
              id: d.id,
              area: (a in AUDIT_AREAS ? a : "other") as AuditArea,
              action: (x.action as string) || "",
              actor: (x.actorName as string) || (x.actorEmail as string) || "অজানা",
              ms: x.createdAt?.toMillis ? (x.createdAt.toMillis() as number) : 0,
            };
          })
        );
      } catch {
        setError(true);
      }
    })();
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (entries || []).filter((e) => (!area || e.area === area) && (!q || `${e.action} ${e.actor}`.toLowerCase().includes(q)));
  }, [entries, area, search]);

  if (error)
    return (
      <p className="flex items-center gap-2 rounded-sm border border-clay/30 bg-clay-soft px-4 py-3 text-sm text-clay">
        <AlertCircle size={15} /> অডিট লগ আনা যায়নি — Firestore Rules (auditLogs-এর নিয়মসহ) Publish করা আছে কিনা দেখুন।
      </p>
    );
  if (!entries)
    return (
      <p className="flex items-center gap-2 text-sm text-ink-soft">
        <Loader2 size={15} className="animate-spin" /> লোড হচ্ছে...
      </p>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-sm border border-line bg-white px-3 py-2">
          <Search size={14} className="text-ink-soft/50" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="নাম, ইমেইল বা কাজ দিয়ে খুঁজুন" className="w-full bg-transparent text-sm text-ink outline-none" />
        </div>
        <select value={area} onChange={(e) => setArea(e.target.value as typeof area)} className="rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-ink">
          <option value="">সব ধরনের কাজ</option>
          {AREA_KEYS.map((k) => (
            <option key={k} value={k}>{AUDIT_AREAS[k]}</option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-sm text-ink-soft">
        {shown.length.toLocaleString("bn-BD")}টা এন্ট্রি (সবচেয়ে নতুন {entries.length.toLocaleString("bn-BD")}টার মধ্যে)
      </p>

      {shown.length === 0 ? (
        <p className="mt-8 flex items-center justify-center gap-2 py-8 text-sm text-ink-soft/60">
          <ScrollText size={16} /> কোনো এন্ট্রি নেই।
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line/60 rounded-sm border border-line bg-white">
          {shown.map((e) => {
            const c = PALETTE[AREA_KEYS.indexOf(e.area) % PALETTE.length];
            return (
              <li key={e.id} className="flex flex-wrap items-start gap-3 px-4 py-3 text-sm">
                <span className="mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ background: c.tint, color: c.ink }}>
                  {AUDIT_AREAS[e.area]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink">{e.action}</p>
                  <p className="mt-0.5 text-xs text-ink-soft/70">
                    {e.actor} · {e.ms ? new Date(e.ms).toLocaleString("bn-BD", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—"}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-ink-soft/60">লগের কোনো এন্ট্রি বদলানো বা মোছা যায় না — এটা ইচ্ছে করেই এমন রাখা হয়েছে, যাতে হিসাবের গরমিল ধরা যায়।</p>
    </div>
  );
}
