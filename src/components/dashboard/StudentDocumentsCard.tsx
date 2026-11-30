"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import { FolderOpen, Loader2, AlertCircle, CheckCircle2, FileText } from "lucide-react";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase";
import { DOC_TYPES, UPLOADER_LABEL, mapStudentDoc, type StudentDoc } from "@/lib/documents";
import UploadField from "@/components/UploadField";

// Documents for one student (birth certificate copy, earlier marksheet, TC...). The student's
// guardian (or the student) can add documents; once added they can't be changed or removed
// from here — mistakes go to the office, which can delete them.
export default function StudentDocumentsCard({
  studentUid,
  studentName,
  uploaderRole,
}: {
  studentUid: string | null | undefined;
  studentName?: string | null;
  uploaderRole: "guardian" | "student";
}) {
  const [docs, setDocs] = useState<StudentDoc[] | null>(null);
  const [title, setTitle] = useState(DOC_TYPES[0]);
  const [note, setNote] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    if (!studentUid) return;
    try {
      const snap = await getDocs(query(collection(getFirebaseDb(), "studentDocuments"), where("studentUid", "==", studentUid)));
      setDocs(snap.docs.map((d) => mapStudentDoc(d.id, d.data())).sort((a, b) => b.ms - a.ms));
    } catch {
      setDocs([]);
    }
  }

  useEffect(() => {
    setDocs(null);
    setFileUrl("");
    setMsg(null);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentUid]);

  async function submit() {
    setMsg(null);
    if (!studentUid) return;
    if (!fileUrl) return setMsg({ ok: false, text: "আগে ফাইলটা আপলোড করুন।" });
    setBusy(true);
    try {
      await addDoc(collection(getFirebaseDb(), "studentDocuments"), {
        studentUid,
        studentName: studentName || "",
        title,
        note: note.trim(),
        fileUrl,
        uploadedBy: getFirebaseAuth().currentUser?.uid || "",
        uploaderRole,
        createdAt: serverTimestamp(),
      });
      setFileUrl("");
      setNote("");
      setMsg({ ok: true, text: "ডকুমেন্ট জমা হয়েছে।" });
      await load();
    } catch {
      setMsg({ ok: false, text: "জমা হয়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।" });
    } finally {
      setBusy(false);
    }
  }

  if (!studentUid) return null;

  return (
    <div className="rounded-xl border border-line bg-white p-6 shadow-sm" style={{ borderTop: "4px solid #f59e0b" }}>
      <div className="flex items-center gap-2">
        <FolderOpen size={17} style={{ color: "#b45309" }} />
        <h2 className="font-display-bn text-lg text-ink">ডকুমেন্ট</h2>
      </div>

      {docs === null ? (
        <p className="mt-3 text-sm text-ink-soft/60">লোড হচ্ছে...</p>
      ) : docs.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft/60">এখনো কোনো ডকুমেন্ট জমা দেওয়া হয়নি।</p>
      ) : (
        <ul className="mt-3 divide-y divide-line/60">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div>
                <p className="font-medium text-ink">{d.title}</p>
                <p className="text-xs text-ink-soft/70">
                  {UPLOADER_LABEL[d.uploaderRole]}
                  {d.ms ? ` · ${new Date(d.ms).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                  {d.note ? ` · ${d.note}` : ""}
                </p>
              </div>
              <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-sm border border-ink px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink hover:text-paper">
                <FileText size={12} /> দেখুন
              </a>
            </li>
          ))}
        </ul>
      )}

      <details className="mt-4 rounded-sm border border-line px-3 py-2">
        <summary className="cursor-pointer text-sm font-semibold text-ink">+ নতুন ডকুমেন্ট জমা দিন</summary>
        <div className="mt-3 space-y-3">
          <select value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-sm border border-line bg-paper-raised px-3 py-2 text-sm text-ink outline-none focus:border-ink">
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <UploadField kind="file" value={fileUrl} onChange={setFileUrl} hint="ছবি বা PDF — ১০ MB পর্যন্ত" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="কিছু লিখতে চাইলে (ঐচ্ছিক)" className="w-full rounded-sm border border-line bg-paper-raised px-3 py-2 text-sm text-ink outline-none focus:border-ink" />
          {msg && (
            <p className={`flex items-start gap-1.5 text-xs ${msg.ok ? "text-teal-deep" : "text-clay"}`}>
              {msg.ok ? <CheckCircle2 size={13} className="mt-0.5 shrink-0" /> : <AlertCircle size={13} className="mt-0.5 shrink-0" />} {msg.text}
            </p>
          )}
          <button type="button" onClick={submit} disabled={busy} className="flex items-center gap-2 rounded-sm bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-gold-deep disabled:opacity-60">
            {busy && <Loader2 size={14} className="animate-spin" />} জমা দিন
          </button>
          <p className="text-[11px] leading-relaxed text-ink-soft/70">
            একবার জমা দিলে এখান থেকে বদলানো বা মোছা যায় না — ভুল হলে অফিসকে জানান। ফাইলের লিংক শুধু আপনি ও অফিস দেখতে পায়, তবে
            লিংক হাতে পেলে যে কেউ খুলতে পারে — তাই খুব গোপনীয় কাগজ (যেমন পরিচয়পত্রের পুরো কপি) অনলাইনে দিতে না চাইলে অফিসে সরাসরি দিন।
          </p>
        </div>
      </details>
    </div>
  );
}
