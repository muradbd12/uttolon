"use client";

import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { AlertCircle, CheckCircle2, FileText, FolderOpen, Loader2, Search, Trash2 } from "lucide-react";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase";
import { DOC_TYPES, UPLOADER_LABEL, mapStudentDoc, type StudentDoc } from "@/lib/documents";
import { logAudit } from "@/lib/audit";
import UploadField from "@/components/UploadField";

type Student = { uid: string; name: string; className: string };
const inputCls = "w-full rounded-sm border border-line bg-paper-raised px-3 py-2 text-sm text-ink outline-none focus:border-ink";

export default function AdminDocuments() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [docs, setDocs] = useState<StudentDoc[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [find, setFind] = useState("");
  const [listSearch, setListSearch] = useState("");
  const [uid, setUid] = useState("");
  const [title, setTitle] = useState(DOC_TYPES[0]);
  const [note, setNote] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const snap = await getDocs(query(collection(getFirebaseDb(), "studentDocuments"), orderBy("createdAt", "desc"), limit(300)));
      setDocs(snap.docs.map((d) => mapStudentDoc(d.id, d.data())));
    } catch {
      setDocs([]);
      setMsg({ ok: false, text: "তালিকা আনা যায়নি — Firestore Rules (studentDocuments-এর নিয়মসহ) Publish করা আছে কিনা দেখুন।" });
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(query(collection(getFirebaseDb(), "users"), where("role", "==", "student")));
        setStudents(
          snap.docs
            .map((d) => ({ uid: d.id, name: (d.data().name as string) || "নাম নেই", className: (d.data().className as string) || "" }))
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } catch {
        setStudents([]);
      }
    })();
    void load();
  }, []);

  const options = useMemo(() => {
    const q = find.trim().toLowerCase();
    return (students || []).filter((s) => !q || `${s.name} ${s.className}`.toLowerCase().includes(q));
  }, [students, find]);

  const shown = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return (docs || []).filter((d) => !q || `${d.studentName} ${d.title}`.toLowerCase().includes(q));
  }, [docs, listSearch]);

  async function add() {
    setMsg(null);
    const st = (students || []).find((s) => s.uid === uid);
    if (!st) return setMsg({ ok: false, text: "আগে শিক্ষার্থী বাছুন।" });
    if (!fileUrl) return setMsg({ ok: false, text: "আগে ফাইলটা আপলোড করুন।" });
    setBusy(true);
    try {
      await addDoc(collection(getFirebaseDb(), "studentDocuments"), {
        studentUid: st.uid,
        studentName: st.name,
        title,
        note: note.trim(),
        fileUrl,
        uploadedBy: getFirebaseAuth().currentUser?.uid || "",
        uploaderRole: "admin",
        createdAt: serverTimestamp(),
      });
      logAudit("document", `ডকুমেন্ট যোগ করা হয়েছে: ${st.name} — ${title}`);
      setFileUrl("");
      setNote("");
      setMsg({ ok: true, text: "ডকুমেন্ট যোগ হয়েছে — শিক্ষার্থী/অভিভাবক নিজেদের ড্যাশবোর্ডে দেখতে পাবে।" });
      await load();
    } catch {
      setMsg({ ok: false, text: "যোগ হয়নি — Firestore Rules Publish করা আছে কিনা দেখুন।" });
    } finally {
      setBusy(false);
    }
  }

  async function remove(d: StudentDoc) {
    if (!window.confirm(`${d.studentName}-এর "${d.title}" ডকুমেন্টটা মুছে ফেলবেন?`)) return;
    try {
      await deleteDoc(doc(getFirebaseDb(), "studentDocuments", d.id));
      logAudit("document", `ডকুমেন্ট মুছে ফেলা হয়েছে: ${d.studentName} — ${d.title}`);
      setDocs((prev) => (prev ? prev.filter((x) => x.id !== d.id) : prev));
    } catch {
      setMsg({ ok: false, text: "মোছা যায়নি।" });
    }
  }

  return (
    <div className="space-y-8">
      {msg && (
        <p className={`flex items-start gap-2 rounded-sm border px-3 py-2 text-sm ${msg.ok ? "border-teal/30 bg-teal-soft text-teal-deep" : "border-clay/30 bg-clay-soft text-clay"}`}>
          {msg.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <AlertCircle size={15} className="mt-0.5 shrink-0" />}
          {msg.text}
        </p>
      )}

      <div className="rounded-sm border border-line bg-paper p-5">
        <h2 className="flex items-center gap-2 font-display-bn text-lg text-ink">
          <FolderOpen size={18} className="text-gold-deep" /> কোনো শিক্ষার্থীর ডকুমেন্ট যোগ করুন
        </h2>
        {students === null ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft"><Loader2 size={14} className="animate-spin" /> লোড হচ্ছে...</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="mb-2 flex items-center gap-2 rounded-sm border border-line bg-paper-raised px-3 py-2">
                <Search size={14} className="text-ink-soft/50" />
                <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="শিক্ষার্থীর নাম বা ক্লাস দিয়ে খুঁজুন" className="w-full bg-transparent text-sm text-ink outline-none" />
              </div>
              <select value={uid} onChange={(e) => setUid(e.target.value)} className={inputCls}>
                <option value="">— শিক্ষার্থী বাছুন ({options.length.toLocaleString("bn-BD")} জন) —</option>
                {options.map((s) => (
                  <option key={s.uid} value={s.uid}>{s.name}{s.className ? ` — ${s.className}` : ""}</option>
                ))}
              </select>
            </div>
            <select value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls}>
              {DOC_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
            </select>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="মন্তব্য (ঐচ্ছিক)" className={inputCls} />
            <div className="sm:col-span-2"><UploadField kind="file" value={fileUrl} onChange={setFileUrl} /></div>
            <button type="button" onClick={add} disabled={busy} className="flex w-fit items-center gap-2 rounded-sm bg-ink px-6 py-2.5 text-sm font-medium text-paper hover:bg-gold-deep disabled:opacity-60">
              {busy && <Loader2 size={14} className="animate-spin" />} যোগ করুন
            </button>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-display-bn text-lg text-ink">জমা পড়া সব ডকুমেন্ট</h2>
        <div className="mt-3 flex items-center gap-2 rounded-sm border border-line bg-white px-3 py-2">
          <Search size={14} className="text-ink-soft/50" />
          <input value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="শিক্ষার্থীর নাম বা ডকুমেন্টের ধরন দিয়ে খুঁজুন" className="w-full bg-transparent text-sm text-ink outline-none" />
        </div>
        {docs === null ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft"><Loader2 size={14} className="animate-spin" /> লোড হচ্ছে...</p>
        ) : shown.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft/60">কোনো ডকুমেন্ট নেই।</p>
        ) : (
          <ul className="mt-3 divide-y divide-line/60 rounded-sm border border-line bg-paper">
            {shown.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink">{d.studentName || "নাম নেই"}</p>
                  <p className="text-ink">{d.title}</p>
                  <p className="text-xs text-ink-soft/70">
                    {UPLOADER_LABEL[d.uploaderRole]}
                    {d.ms ? ` · ${new Date(d.ms).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                    {d.note ? ` · ${d.note}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-sm border border-ink px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink hover:text-paper">
                    <FileText size={12} /> দেখুন
                  </a>
                  <button type="button" onClick={() => remove(d)} className="text-clay hover:text-clay/70" aria-label="মুছুন"><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
