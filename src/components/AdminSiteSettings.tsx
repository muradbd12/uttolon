"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AlertCircle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { getFirebaseDb } from "@/lib/firebase";
import { DEFAULT_SETTINGS, mergeSettings, whatsappDigits, type SiteSettings } from "@/lib/siteSettings";
import { clearSiteSettingsCache } from "@/lib/useSiteSettings";
import { logAudit } from "@/lib/audit";

const inputCls = "mt-1 w-full rounded-sm border border-line bg-paper-raised px-3 py-2 text-sm text-ink outline-none focus:border-ink";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      {children}
      {hint && <span className="mt-1 block text-[11px] font-normal text-ink-soft/70">{hint}</span>}
    </label>
  );
}

export default function AdminSiteSettings() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(getFirebaseDb(), "siteSettings", "main"));
        setS(mergeSettings(snap.exists() ? snap.data() : null));
      } catch {
        setS(DEFAULT_SETTINGS);
        setMsg({ ok: false, text: "সেভ করা সেটিংস পড়া যায়নি — Firestore Rules (siteSettings-এর নিয়মসহ) Publish করা আছে কিনা দেখুন। এখন ডিফল্ট মান দেখানো হচ্ছে।" });
      }
    })();
  }, []);

  if (!s) {
    return (
      <p className="flex items-center gap-2 text-sm text-ink-soft">
        <Loader2 size={15} className="animate-spin" /> লোড হচ্ছে...
      </p>
    );
  }

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((p) => (p ? { ...p, [k]: v } : p));

  async function save() {
    if (!s) return;
    setMsg(null);
    if (s.email && !s.email.includes("@")) return setMsg({ ok: false, text: "ইমেইল ঠিকভাবে লিখুন।" });
    for (const [label, v] of [["Facebook", s.facebook], ["YouTube", s.youtube]] as const) {
      if (v && !/^https?:\/\//i.test(v)) return setMsg({ ok: false, text: `${label} লিংক "https://" দিয়ে শুরু হতে হবে।` });
    }
    const wa = whatsappDigits(s.whatsapp);
    if (wa && wa.length < 11) return setMsg({ ok: false, text: "WhatsApp নম্বর ঠিকভাবে লিখুন (যেমন 01824020933)।" });
    if (s.announcementLink && !/^(https?:\/\/|\/(?!\/))/i.test(s.announcementLink.trim())) return setMsg({ ok: false, text: "ঘোষণার লিংক হয় https:// দিয়ে শুরু হতে হবে, নয়তো সাইটের ভেতরের পথ (যেমন /admission)।" });
    if (s.announcementOn && !s.announcementText.trim()) return setMsg({ ok: false, text: "ঘোষণা বার চালু করলে ঘোষণার লেখা দিন।" });

    const data: SiteSettings = {
      address: s.address.trim(),
      addressBn: s.addressBn.trim(),
      phone1: s.phone1.trim(),
      phone2: s.phone2.trim(),
      email: s.email.trim(),
      hours: s.hours.trim(),
      facebook: s.facebook.trim(),
      youtube: s.youtube.trim(),
      whatsapp: wa,
      announcementOn: s.announcementOn,
      announcementText: s.announcementText.trim(),
      announcementLink: s.announcementLink.trim(),
      announcementLinkLabel: s.announcementLinkLabel.trim(),
    };
    setSaving(true);
    try {
      await setDoc(doc(getFirebaseDb(), "siteSettings", "main"), data);
      clearSiteSettingsCache();
      logAudit("other", `সাইট সেটিংস বদলানো হয়েছে (ফোন ${data.phone1}${data.phone2 ? `, ${data.phone2}` : ""}; ঘোষণা বার ${data.announcementOn ? "চালু" : "বন্ধ"})`);
      setS(mergeSettings(data as unknown as Record<string, unknown>));
      setMsg({ ok: true, text: "সেভ হয়েছে। সাইটে বদল দেখাতে কয়েক মিনিট লাগতে পারে (পেজ রিফ্রেশ করুন)।" });
    } catch {
      setMsg({ ok: false, text: "সেভ হয়নি — Firestore Rules Publish করা আছে কিনা ও ইন্টারনেট দেখুন।" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <p className={`flex items-start gap-2 rounded-sm border px-3 py-2 text-sm ${msg.ok ? "border-teal/30 bg-teal-soft text-teal-deep" : "border-clay/30 bg-clay-soft text-clay"}`}>
          {msg.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <AlertCircle size={15} className="mt-0.5 shrink-0" />}
          {msg.text}
        </p>
      )}

      <section className="rounded-sm border border-line bg-paper p-5">
        <h2 className="font-display-bn text-lg text-ink">যোগাযোগ</h2>
        <p className="mt-1 text-xs text-ink-soft/70">ফুটার, হোমপেজের যোগাযোগ অংশ ও /contact পেজে দেখায়।</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="ঠিকানা (ওয়েবসাইটে)"><input value={s.address} onChange={(e) => set("address", e.target.value)} className={inputCls} /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="ঠিকানা (বাংলায় — ভর্তি ফর্ম ও রশিদে ছাপা হয়)"><input value={s.addressBn} onChange={(e) => set("addressBn", e.target.value)} className={inputCls} /></Field>
          </div>
          <Field label="ফোন ১"><input value={s.phone1} onChange={(e) => set("phone1", e.target.value)} className={inputCls} /></Field>
          <Field label="ফোন ২ (ঐচ্ছিক)"><input value={s.phone2} onChange={(e) => set("phone2", e.target.value)} className={inputCls} /></Field>
          <Field label="ইমেইল"><input value={s.email} onChange={(e) => set("email", e.target.value)} className={inputCls} /></Field>
          <Field label="অফিস সময়"><input value={s.hours} onChange={(e) => set("hours", e.target.value)} className={inputCls} /></Field>
        </div>
      </section>

      <section className="rounded-sm border border-line bg-paper p-5">
        <h2 className="font-display-bn text-lg text-ink">সোশ্যাল মিডিয়া ও WhatsApp</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Facebook পেজ" hint='লিংক "https://" দিয়ে শুরু'><input value={s.facebook} onChange={(e) => set("facebook", e.target.value)} className={inputCls} /></Field>
          <Field label="YouTube চ্যানেল" hint='লিংক "https://" দিয়ে শুরু'><input value={s.youtube} onChange={(e) => set("youtube", e.target.value)} className={inputCls} /></Field>
          <div className="sm:col-span-2">
            <Field label="WhatsApp নম্বর (বই অর্ডার যায় যেখানে)" hint="যেমন 01824020933 — নিজে থেকে 88 যোগ হয়ে যাবে"><input value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} inputMode="tel" className={inputCls} /></Field>
          </div>
        </div>
      </section>

      <section className="rounded-sm border border-line bg-paper p-5">
        <h2 className="font-display-bn text-lg text-ink">ঘোষণা বার</h2>
        <p className="mt-1 text-xs text-ink-soft/70">সাইটের সবচেয়ে ওপরে একটা রঙিন স্ট্রিপে দেখায় — যেমন "ভর্তি চলছে, আসন সীমিত"। দর্শক চাইলে ✕ চেপে বন্ধ করতে পারে।</p>
        <label className="mt-4 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={s.announcementOn} onChange={(e) => set("announcementOn", e.target.checked)} /> ঘোষণা বার চালু
        </label>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="ঘোষণার লেখা"><input value={s.announcementText} onChange={(e) => set("announcementText", e.target.value)} className={inputCls} placeholder="যেমন: নতুন ব্যাচে ভর্তি চলছে — আসন সীমিত" /></Field>
          </div>
          <Field label="লিংক (ঐচ্ছিক)" hint="সাইটের ভেতরের হলে শুধু /admission লিখুন"><input value={s.announcementLink} onChange={(e) => set("announcementLink", e.target.value)} className={inputCls} placeholder="/admission" /></Field>
          <Field label="লিংকের লেখা (ঐচ্ছিক)"><input value={s.announcementLinkLabel} onChange={(e) => set("announcementLinkLabel", e.target.value)} className={inputCls} placeholder="ভর্তি হোন" /></Field>
        </div>
        {s.announcementOn && s.announcementText.trim() && (
          <div className="mt-4 rounded-sm px-4 py-2 text-center text-sm text-white" style={{ background: "linear-gradient(90deg,#14213b,#1d4ed8 55%,#6d28d9)" }}>
            {s.announcementText}{s.announcementLink ? ` · ${s.announcementLinkLabel || "বিস্তারিত"} →` : ""}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={saving} className="flex items-center gap-2 rounded-sm bg-ink px-7 py-3 text-sm font-medium text-paper hover:bg-gold-deep disabled:opacity-60">
          {saving && <Loader2 size={14} className="animate-spin" />} সেভ করুন
        </button>
        <button type="button" onClick={() => setS({ ...DEFAULT_SETTINGS })} disabled={saving} className="flex items-center gap-1.5 text-sm text-ink-soft underline">
          <RotateCcw size={13} /> শুরুর মানে ফিরুন (সেভ না করা পর্যন্ত বদলায় না)
        </button>
      </div>

      <p className="rounded-sm border border-gold/30 bg-gold-soft/40 p-3 text-xs leading-relaxed text-ink">
        সৎ কথা: Google-কে দেওয়া "প্রতিষ্ঠানের তথ্য" (সার্চ রেজাল্টের কার্ড) আর Privacy/Terms/Refund পেজের লেখার ইমেইল এখানকার সেটিংসে বদলায় না —
        ওগুলো আলাদা ফাইলে আছে। ফোন/ঠিকানা বদলালে ওগুলো বদলাতে চাইলে আমাকে বলবেন।
      </p>
    </div>
  );
}
