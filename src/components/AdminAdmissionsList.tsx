"use client";

import { useState, useEffect } from "react";
import { logAudit } from "@/lib/audit";
import { useRouter } from "next/navigation";
import { collection, getDocs, orderBy, query, doc, updateDoc, deleteDoc, runTransaction, serverTimestamp, type Timestamp } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { AlertTriangle, Inbox, Loader2, ChevronDown, ChevronUp, Check, X, UserPlus, Printer, XCircle, Pencil, Trash2, Wallet, AlertCircle, Receipt } from "lucide-react";
import AdmissionReceiptCard from "@/components/AdmissionReceiptCard";
import PaymentVoucherCard, { type VoucherData } from "@/components/PaymentVoucherCard";
import { printIsolated } from "@/lib/printReceipt";
import { withTimeout } from "@/lib/withTimeout";
import { toEnglishDigits } from "@/lib/numberInput";

type Application = {
  id: string;
  studentNameBn?: string;
  studentNameEn?: string;
  dob?: string;
  gender?: string;
  className?: string;
  group?: string;
  rollNumber?: string;
  studentIdNumber?: string;
  religion?: string;
  nationality?: string;
  mobile?: string;
  email?: string;

  fatherName?: string;
  motherName?: string;
  guardianName?: string;
  guardianMobile?: string;
  guardianOccupation?: string;
  monthlyIncome?: string;

  address?: string;
  thana?: string;
  district?: string;
  postCode?: string;

  previousInstitution?: string;
  examName?: string;
  passingYear?: string;
  previousResult?: string;
  weakSubjects?: string;
  specialComments?: string;

  program?: string;
  batch?: string;
  preferredSubject?: string;
  classSchedule?: string;

  referralSource?: string;
  referralOther?: string;

  totalFee?: number;
  totalPaid?: number;
  due?: number;
  shortId?: string;

  status?: "new" | "confirmed" | "rejected";
  submittedAt?: Timestamp;
};

const statusLabel: Record<string, string> = {
  new: "পর্যালোচনার অপেক্ষায়",
  confirmed: "ভর্তি নিশ্চিত",
  rejected: "প্রত্যাখ্যাত",
};

const statusClass: Record<string, string> = {
  new: "bg-gold-soft text-gold-deep",
  confirmed: "bg-teal-soft text-teal-deep",
  rejected: "bg-clay-soft text-clay",
};

function formatDate(ts?: Timestamp) {
  if (!ts) return "";
  return ts.toDate().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
}

function Item({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-soft/60">{label}</dt>
      <dd className="text-ink">{value || "—"}</dd>
    </div>
  );
}

const editableFields: { key: keyof Application; label: string }[] = [
  { key: "studentNameBn", label: "নাম (বাংলায়)" },
  { key: "studentNameEn", label: "নাম (ইংরেজি)" },
  { key: "dob", label: "জন্ম তারিখ" },
  { key: "gender", label: "লিঙ্গ" },
  { key: "className", label: "শ্রেণি" },
  { key: "group", label: "গ্রুপ" },
  { key: "rollNumber", label: "রোল নম্বর" },
  { key: "studentIdNumber", label: "ছাত্র/ছাত্রী আইডি" },
  { key: "religion", label: "ধর্ম" },
  { key: "nationality", label: "জাতীয়তা" },
  { key: "mobile", label: "মোবাইল" },
  { key: "email", label: "ইমেইল" },
  { key: "fatherName", label: "পিতার নাম" },
  { key: "motherName", label: "মাতার নাম" },
  { key: "guardianName", label: "অভিভাবকের নাম" },
  { key: "guardianMobile", label: "অভিভাবকের মোবাইল" },
  { key: "guardianOccupation", label: "অভিভাবকের পেশা" },
  { key: "monthlyIncome", label: "মাসিক আয়" },
  { key: "address", label: "ঠিকানা" },
  { key: "thana", label: "থানা/উপজেলা" },
  { key: "district", label: "জেলা" },
  { key: "postCode", label: "পোস্ট কোড" },
  { key: "previousInstitution", label: "পূর্ববর্তী প্রতিষ্ঠান" },
  { key: "examName", label: "পরীক্ষা" },
  { key: "passingYear", label: "পাশের সাল" },
  { key: "previousResult", label: "পূর্ববর্তী ফলাফল" },
  { key: "weakSubjects", label: "দুর্বল বিষয়" },
  { key: "specialComments", label: "বিশেষ মন্তব্য" },
  { key: "program", label: "প্রোগ্রাম" },
  { key: "batch", label: "ব্যাচ" },
  { key: "preferredSubject", label: "পছন্দের বিষয়" },
  { key: "classSchedule", label: "ক্লাস শিডিউল" },
  { key: "referralSource", label: "কিভাবে জানলেন" },
  { key: "referralOther", label: "অন্যান্য (কিভাবে জানলেন)" },
];

type PayHistoryRow = { id: string; ts: number; amount: number; method: string; purpose: string };

export default function AdminAdmissionsList() {
  const router = useRouter();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [printingApp, setPrintingApp] = useState<Application | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Application | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [feeInput, setFeeInput] = useState("");
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("ক্যাশ (হাতে হাতে)");
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [history, setHistory] = useState<PayHistoryRow[] | null>(null);
  const [voucher, setVoucher] = useState<VoucherData | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const db = getFirebaseDb();
        const q = query(collection(db, "admissions"), orderBy("submittedAt", "desc"));
        const snapshot = await getDocs(q);
        setApps(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Application)));
      } catch {
        setError(true);
      }
    }
    load();
  }, []);

  async function setStatus(id: string, status: "confirmed" | "rejected") {
    setBusyId(id);
    try {
      await updateDoc(doc(getFirebaseDb(), "admissions", id), { status });
      setApps((prev) => (prev ? prev.map((a) => (a.id === id ? { ...a, status } : a)) : prev));
    } catch {
      setError(true);
    } finally {
      setBusyId(null);
    }
  }

  function createAccountFrom(a: Application) {
    const params = new URLSearchParams({
      prefillName: a.studentNameBn || a.studentNameEn || "",
      prefillClass: a.className || "",
      prefillGuardianMobile: a.guardianMobile || "",
      prefillIdentifier: a.mobile || "",
      prefillAdmissionId: a.id,
    });
    router.push(`/admin/users?${params.toString()}`);
  }

  function startEdit(a: Application) {
    setEditDraft({ ...a });
    setEditingId(a.id);
    setExpandedId(a.id);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditDraft(null);
  }

  async function saveEdit() {
    if (!editDraft) return;
    const id = editDraft.id;
    const fields: Record<string, string> = {};
    editableFields.forEach((f) => {
      fields[f.key as string] = (editDraft[f.key] as string) || "";
    });
    setBusyId(id);
    try {
      await updateDoc(doc(getFirebaseDb(), "admissions", id), fields);
      setApps((prev) => (prev ? prev.map((x) => (x.id === id ? { ...x, ...fields } : x)) : prev));
      setEditingId(null);
      setEditDraft(null);
    } catch {
      setError(true);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(a: Application) {
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে "${a.studentNameBn || a.studentNameEn || "এই আবেদনটি"}" মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।`
    );
    if (!confirmed) return;

    setBusyId(a.id);
    try {
      await withTimeout(deleteDoc(doc(getFirebaseDb(), "admissions", a.id)));
      setApps((prev) => (prev ? prev.filter((x) => x.id !== a.id) : prev));
      logAudit("admission", `ভর্তি আবেদন মুছে ফেলা হয়েছে: ${a.studentNameBn || a.studentNameEn || "নাম নেই"} (${a.shortId || a.id.slice(0, 8).toUpperCase()})`);
    } catch {
      setError(true);
    } finally {
      setBusyId(null);
    }
  }

  async function loadHistory(a: Application) {
    setHistory(null);
    try {
      const snap = await getDocs(collection(getFirebaseDb(), "admissions", a.id, "payments"));
      const rows = snap.docs
        .map((d) => {
          const x = d.data();
          return {
            id: d.id,
            ts: x.paidAt && typeof x.paidAt.toMillis === "function" ? (x.paidAt.toMillis() as number) : 0,
            amount: Number(x.amount) || 0,
            method: (x.method as string) || "",
            purpose: (x.monthOrPurpose as string) || "",
          };
        })
        .sort((p, q) => p.ts - q.ts);
      setHistory(rows);
    } catch {
      setHistory([]);
    }
  }

  // Money receipt for ONE earlier payment (never the admission form).
  function receiptFromHistory(a: Application, rows: PayHistoryRow[], i: number): VoucherData {
    const upTo = rows.slice(0, i + 1).reduce((sum, r) => sum + r.amount, 0);
    const fee = a.totalFee || 0;
    const r = rows[i];
    return {
      studentNameBn: a.studentNameBn,
      studentNameEn: a.studentNameEn,
      applicationId: a.shortId || a.id.slice(0, 8).toUpperCase(),
      className: a.className,
      group: a.group,
      program: a.program,
      mobile: a.mobile,
      voucherId: `${(a.shortId || a.id).slice(0, 6).toUpperCase()}-V${i + 1}`,
      paymentDate: (r.ts ? new Date(r.ts) : new Date()).toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      amountPaidNow: r.amount,
      method: r.method || "—",
      monthOrPurpose: r.purpose || "ভর্তি ফি",
      totalFee: fee,
      totalPaid: upTo,
      due: Math.max(fee - upTo, 0),
    };
  }

  function startPay(a: Application) {
    setPayError(null);
    setPayingId(a.id);
    void loadHistory(a);
    setFeeInput(a.totalFee ? String(a.totalFee) : "");
    setEditingFeeId(null);
    setPayAmount(a.due ? String(a.due) : "");
    setVoucher(null);
  }

  function cancelPay() {
    setPayError(null);
    setPayingId(null);
    setEditingFeeId(null);
    setVoucher(null);
  }

  async function handleSetFee(a: Application) {
    const fee = Math.max(Math.round(Number(feeInput) || 0), 0);
    if (fee <= 0) return;
    setPayBusy(true);
    try {
      const paid = a.totalPaid || 0;
      const newDue = fee - paid;
      await updateDoc(doc(getFirebaseDb(), "admissions", a.id), { totalFee: fee, due: newDue });
      setApps((prev) => (prev ? prev.map((x) => (x.id === a.id ? { ...x, totalFee: fee, due: newDue } : x)) : prev));
      setEditingFeeId(null);
      setPayAmount(newDue > 0 ? String(newDue) : "");
      logAudit("fee", `ভর্তি ফি বদলানো: ${a.studentNameBn || a.studentNameEn || "নাম নেই"} — ${a.totalFee || 0} টাকা থেকে ${fee} টাকা`);
    } catch {
      setPayError("ফি আপডেট করা যায়নি — আবার চেষ্টা করুন।");
    } finally {
      setPayBusy(false);
    }
  }

  async function handleRecordPayment(a: Application) {
    const wanted = Math.round(Number(payAmount) || 0);
    if (wanted <= 0) return;

    setPayBusy(true);
    setPayError(null);
    try {
      const db = getFirebaseDb();
      const ref = doc(db, "admissions", a.id);
      const existing = await withTimeout(getDocs(collection(db, "admissions", a.id, "payments")));
      const paymentNo = existing.size + 1;

      // Latest totals are read inside a transaction, so a payment made elsewhere
      // (e.g. by the guardian) is never overwritten by stale numbers on screen.
      const result = await withTimeout(
        runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists()) throw new Error("not_found");
          const cur = snap.data();
          const curFee = Number(cur.totalFee) || 0;
          const curPaid = Number(cur.totalPaid) || 0;
          const curDue = Math.max(curFee - curPaid, 0);
          const pay = Math.min(wanted, curDue);
          if (pay <= 0) throw new Error("nothing_due");
          const newPaid = curPaid + pay;
          const newDue = curFee - newPaid;
          tx.set(doc(collection(db, "admissions", a.id, "payments")), {
            amount: pay,
            method: payMethod,
            monthOrPurpose: "ভর্তি ফি (কিস্তি)",
            paidAt: serverTimestamp(),
          });
          tx.update(ref, { totalPaid: newPaid, due: newDue });
          return { pay, fee: curFee, newPaid, newDue };
        })
      );

      setApps((prev) =>
        prev
          ? prev.map((x) =>
              x.id === a.id ? { ...x, totalFee: result.fee, totalPaid: result.newPaid, due: result.newDue } : x
            )
          : prev
      );
      setVoucher({
        studentNameBn: a.studentNameBn,
        studentNameEn: a.studentNameEn,
        applicationId: a.shortId || a.id.slice(0, 8).toUpperCase(),
        className: a.className,
        group: a.group,
        program: a.program,
        mobile: a.mobile,
        voucherId: `${(a.shortId || a.id).slice(0, 6).toUpperCase()}-V${paymentNo}`,
        paymentDate: new Date().toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" }),
        amountPaidNow: result.pay,
        method: payMethod,
        monthOrPurpose: "কিস্তি (অ্যাডমিন কর্তৃক)",
        totalFee: result.fee,
        totalPaid: result.newPaid,
        due: result.newDue,
      });
      setPayAmount("");
      void loadHistory(a);
      logAudit("payment", `পেমেন্ট নেওয়া হয়েছে: ${a.studentNameBn || a.studentNameEn || "নাম নেই"} (${a.shortId || a.id.slice(0, 8).toUpperCase()}) — ${result.pay} টাকা, ${payMethod}; বকেয়া এখন ${Math.max(result.newDue, 0)} টাকা`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setPayError(
        msg === "nothing_due"
          ? "এই আবেদনে আর কোনো বকেয়া নেই — পেজ রিফ্রেশ করে দেখুন।"
          : "পেমেন্ট সেভ করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।"
      );
    } finally {
      setPayBusy(false);
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-sm border border-dashed border-line p-12 text-center">
        <AlertTriangle size={20} className="text-clay" />
        <p className="text-sm text-ink-soft">
          আবেদনের তালিকা আনা যায়নি — Firestore Database চালু আছে কিনা এবং
          security rules-এ অ্যাডমিনের read অনুমতি দেওয়া আছে কিনা যাচাই করুন।
        </p>
      </div>
    );
  }

  if (apps === null) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-soft">
        <Loader2 size={18} className="animate-spin" />
        <span className="text-sm">লোড হচ্ছে...</span>
      </div>
    );
  }

  if (apps.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-sm border border-dashed border-line p-12 text-center">
        <Inbox size={20} className="text-ink-soft/40" />
        <p className="text-sm text-ink-soft/60">এখনো কোনো আবেদন জমা পড়েনি।</p>
      </div>
    );
  }

  return (
    <>
    <ul className="space-y-3 print:hidden">
      {apps.map((a) => {
        const isOpen = expandedId === a.id;
        return (
          <li key={a.id} className="rounded-sm border border-line">
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : a.id)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
            >
              <div>
                <p className="text-[15px] text-ink">{a.studentNameBn || a.studentNameEn || "—"}</p>
                <p className="mt-0.5 text-xs text-ink-soft/60">
                  {a.mobile} · {a.className} · {formatDate(a.submittedAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className={`rounded-sm px-2 py-0.5 text-xs font-medium ${statusClass[a.status || "new"]}`}>
                  {statusLabel[a.status || "new"]}
                </span>
                {isOpen ? <ChevronUp size={16} className="text-ink-soft" /> : <ChevronDown size={16} className="text-ink-soft" />}
              </div>
            </button>

            {isOpen && editingId === a.id && editDraft && (
              <div className="border-t border-line px-4 py-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gold-deep">তথ্য সম্পাদনা করুন</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {editableFields.map((f) => (
                    <label key={f.key as string} className="block text-xs">
                      <span className="text-ink-soft/70">{f.label}</span>
                      <input
                        type="text"
                        value={(editDraft[f.key] as string) || ""}
                        onChange={(e) =>
                          setEditDraft((prev) => (prev ? { ...prev, [f.key]: e.target.value } : prev))
                        }
                        className="mt-1 w-full rounded-sm border border-line bg-paper-raised px-2 py-1.5 text-[13px] text-ink outline-none focus:border-ink"
                      />
                    </label>
                  ))}
                </div>
                <div className="mt-4 flex gap-2 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={saveEdit}
                    disabled={busyId === a.id}
                    className="flex items-center gap-1.5 rounded-sm bg-teal-deep px-4 py-2 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                  >
                    {busyId === a.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} সেভ করুন
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    disabled={busyId === a.id}
                    className="rounded-sm border border-line px-4 py-2 text-xs text-ink-soft hover:border-ink hover:text-ink disabled:opacity-50"
                  >
                    বাতিল করুন
                  </button>
                </div>
              </div>
            )}

            {isOpen && editingId !== a.id && (
              <div className="border-t border-line px-4 py-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gold-deep">শিক্ষার্থীর তথ্য</p>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                  <Item label="নাম (ইংরেজি)" value={a.studentNameEn} />
                  <Item label="জন্ম তারিখ" value={a.dob} />
                  <Item label="লিঙ্গ" value={a.gender} />
                  <Item label="রোল নম্বর" value={a.rollNumber} />
                  <Item label="ছাত্র/ছাত্রী আইডি" value={a.studentIdNumber} />
                  <Item label="ধর্ম" value={a.religion} />
                  <Item label="জাতীয়তা" value={a.nationality} />
                  <Item label="ইমেইল" value={a.email} />
                </dl>

                <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-gold-deep">পিতা-মাতা / অভিভাবক</p>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                  <Item label="বাবার নাম" value={a.fatherName} />
                  <Item label="মায়ের নাম" value={a.motherName} />
                  <Item label="অভিভাবকের নাম" value={a.guardianName} />
                  <Item label="অভিভাবকের নম্বর" value={a.guardianMobile} />
                  <Item label="অভিভাবকের পেশা" value={a.guardianOccupation} />
                  <Item label="মাসিক আয়" value={a.monthlyIncome} />
                </dl>

                <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-gold-deep">ঠিকানা</p>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                  <Item label="ঠিকানা" value={a.address} />
                  <Item label="থানা/উপজেলা" value={a.thana} />
                  <Item label="জেলা" value={a.district} />
                  <Item label="পোস্ট কোড" value={a.postCode} />
                </dl>

                <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-gold-deep">একাডেমিক ও প্রোগ্রাম</p>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
                  <Item label="পূর্ববর্তী প্রতিষ্ঠান" value={a.previousInstitution} />
                  <Item label="পরীক্ষা" value={a.examName} />
                  <Item label="পাশের সাল" value={a.passingYear} />
                  <Item label="পূর্ববর্তী ফলাফল" value={a.previousResult} />
                  <Item label="দুর্বল বিষয়" value={a.weakSubjects} />
                  <Item label="প্রোগ্রাম" value={a.program} />
                  <Item label="ব্যাচ" value={a.batch} />
                  <Item label="পছন্দের বিষয়" value={a.preferredSubject} />
                  <Item label="ক্লাস শিডিউল" value={a.classSchedule} />
                  <Item label="কিভাবে জানলেন" value={a.referralSource === "অন্যান্য" ? a.referralOther : a.referralSource} />
                </dl>
                {a.specialComments && (
                  <p className="mt-3 text-sm text-ink-soft">
                    <span className="text-xs text-ink-soft/60">বিশেষ মন্তব্য: </span>{a.specialComments}
                  </p>
                )}

                <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-gold-deep">ভর্তি ফি</p>
                {a.totalFee ? (
                  <div className="grid grid-cols-3 gap-2 rounded-sm border border-line bg-paper-raised p-2 text-center text-xs">
                    <div>
                      <p className="text-ink-soft/60">মোট ফি</p>
                      <p className="font-bold text-ink">{a.totalFee.toLocaleString("bn-BD")} টাকা</p>
                    </div>
                    <div className="border-x border-line">
                      <p className="text-ink-soft/60">পরিশোধিত</p>
                      <p className="font-bold text-teal-deep">{(a.totalPaid || 0).toLocaleString("bn-BD")} টাকা</p>
                    </div>
                    <div>
                      <p className="text-ink-soft/60">বকেয়া</p>
                      <p className={`font-bold ${(a.due || 0) > 0 ? "text-clay" : "text-teal-deep"}`}>
                        {Math.max(a.due || 0, 0).toLocaleString("bn-BD")} টাকা
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-ink-soft/60">এখনো ফি নির্ধারণ করা হয়নি।</p>
                )}
                <p className="mt-1.5 text-xs text-ink-soft/50">
                  (প্রতি মাসের বেতনের হিসাব এখন "ফি ব্যবস্থাপনা" (/admin/fees) পেজ থেকে করা হয় — এখানে শুধু এককালীন ভর্তি ফি।)
                </p>

                {payingId === a.id && (
                  <div className="mt-2 rounded-sm border border-gold-soft bg-gold-soft/20 p-3">
                    {payError && (
                      <p className="mb-2 flex items-start gap-1.5 rounded-sm border border-clay/30 bg-clay-soft px-2.5 py-1.5 text-xs text-clay">
                        <AlertCircle size={13} className="mt-0.5 shrink-0" /> {payError}
                      </p>
                    )}
                    {voucher ? (
                      <div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-ink">টাকার রশিদ (শুধু এই পেমেন্টের) ✓</p>
                          <div className="flex items-center gap-3">
                            <button type="button" onClick={() => setVoucher(null)} className="text-xs text-ink-soft underline">
                              ← পেমেন্ট তালিকা
                            </button>
                            <button type="button" onClick={cancelPay} className="text-xs text-ink-soft underline">
                              বন্ধ করুন
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => printIsolated("printable-voucher")}
                          className="mt-2 flex items-center gap-1.5 rounded-sm bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-gold-deep"
                        >
                          <Printer size={13} /> টাকার রশিদ প্রিন্ট করুন
                        </button>
                        <div className="mt-3">
                          <PaymentVoucherCard data={voucher} />
                        </div>
                      </div>
                    ) : !a.totalFee ? (
                      <div>
                        <p className="text-sm font-medium text-ink">প্রথমে ফি নির্ধারণ করুন</p>
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={feeInput}
                            onChange={(e) => setFeeInput(toEnglishDigits(e.target.value))}
                            placeholder="মোট ফি লিখুন"
                            className="w-32 rounded-sm border border-line bg-paper-raised px-2 py-1.5 text-sm text-ink outline-none focus:border-ink"
                          />
                          <button
                            type="button"
                            onClick={() => handleSetFee(a)}
                            disabled={payBusy}
                            className="rounded-sm bg-teal-deep px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                          >
                            ফি সেট করুন
                          </button>
                          <button type="button" onClick={cancelPay} className="text-xs text-ink-soft underline">
                            বাতিল
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between text-sm">
                          <p className="text-ink-soft">
                            মোট ফি: <span className="font-medium text-ink">{(a.totalFee || 0).toLocaleString("bn-BD")} টাকা</span>
                          </p>
                          <button
                            type="button"
                            onClick={() => setEditingFeeId(editingFeeId === a.id ? null : a.id)}
                            className="text-xs text-ink-soft underline"
                          >
                            {editingFeeId === a.id ? "বন্ধ করুন" : "ফি বাড়ান/কমান"}
                          </button>
                        </div>

                        {editingFeeId === a.id && (
                          <div className="mt-2 flex items-center gap-2 rounded-sm border border-line bg-paper-raised p-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={feeInput}
                              onChange={(e) => setFeeInput(toEnglishDigits(e.target.value))}
                              placeholder="নতুন মোট ফি লিখুন"
                              className="w-32 rounded-sm border border-line bg-paper px-2 py-1.5 text-sm text-ink outline-none focus:border-ink"
                            />
                            <button
                              type="button"
                              onClick={() => handleSetFee(a)}
                              disabled={payBusy}
                              className="rounded-sm bg-teal-deep px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                            >
                              ফি আপডেট করুন
                            </button>
                          </div>
                        )}

                        {(a.due || 0) <= 0 ? (
                          <div className="mt-3 flex items-center justify-between">
                            <p className="text-sm text-teal-deep">সম্পূর্ণ পরিশোধিত — কোনো বকেয়া নেই।</p>
                            <button type="button" onClick={cancelPay} className="text-xs text-ink-soft underline">
                              বন্ধ করুন
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3">
                            <label className="text-xs text-ink-soft">
                              কত টাকা নিচ্ছেন (বকেয়া {(a.due || 0).toLocaleString("bn-BD")} টাকা)
                            </label>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                value={payAmount}
                                onChange={(e) => setPayAmount(toEnglishDigits(e.target.value))}
                                placeholder="কত টাকা"
                                className="w-32 rounded-sm border border-line bg-paper-raised px-2 py-1.5 text-sm text-ink outline-none focus:border-ink"
                              />
                              <button
                                type="button"
                                onClick={() => setPayAmount(String(a.due || 0))}
                                className="rounded-sm border border-line px-2 py-1.5 text-xs text-ink-soft hover:border-ink hover:text-ink"
                              >
                                সম্পূর্ণ বকেয়া বসান
                              </button>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <select
                                value={payMethod}
                                onChange={(e) => setPayMethod(e.target.value)}
                                className="rounded-sm border border-line bg-paper-raised px-2 py-1.5 text-xs text-ink outline-none focus:border-ink"
                              >
                                <option>ক্যাশ (হাতে হাতে)</option>
                                <option>বিকাশ</option>
                                <option>নগদ (Nagad)</option>
                                <option>রকেট</option>
                                <option>ব্যাংক ট্রান্সফার</option>
                                <option>অন্যান্য</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRecordPayment(a)}
                                disabled={payBusy || !payAmount || Number(payAmount) <= 0}
                                className="flex items-center gap-1.5 rounded-sm bg-teal-deep px-4 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                              >
                                {payBusy && <Loader2 size={12} className="animate-spin" />} পেমেন্ট নিশ্চিত করুন
                              </button>
                              <button type="button" onClick={cancelPay} className="text-xs text-ink-soft underline">
                                বাতিল
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {!voucher && (
                      <div className="mt-4 border-t border-gold-soft pt-3">
                        <p className="text-sm font-semibold text-ink">এ পর্যন্ত পেমেন্ট ও টাকার রশিদ</p>
                        {history === null ? (
                          <p className="mt-2 text-xs text-ink-soft/60">লোড হচ্ছে...</p>
                        ) : history.length === 0 ? (
                          <p className="mt-2 text-xs text-ink-soft/60">এখনো কোনো পেমেন্ট রেকর্ড নেই।</p>
                        ) : (
                          <ul className="mt-2 divide-y divide-line/60">
                            {history.map((h, i) => (
                              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                                <span className="text-ink-soft">
                                  <span className="font-semibold text-ink">পেমেন্ট {(i + 1).toLocaleString("bn-BD")}</span>
                                  {" · "}
                                  {h.ts
                                    ? new Date(h.ts).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })
                                    : "—"}
                                  {" · "}
                                  {h.method || "—"}
                                </span>
                                <span className="flex items-center gap-2">
                                  <span className="text-[15px] font-bold text-ink">{h.amount.toLocaleString("bn-BD")} টাকা</span>
                                  <button
                                    type="button"
                                    onClick={() => setVoucher(receiptFromHistory(a, history, i))}
                                    className="flex items-center gap-1 rounded-sm border border-ink px-2.5 py-1 text-xs font-medium text-ink hover:bg-ink hover:text-paper"
                                  >
                                    <Receipt size={12} /> রশিদ
                                  </button>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={() => setPrintingApp(a)}
                    className="flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-ink hover:text-ink"
                  >
                    <Printer size={13} /> ভর্তি ফর্ম প্রিন্ট
                  </button>
                  <button
                    type="button"
                    onClick={() => startPay(a)}
                    className="flex items-center gap-1.5 rounded-sm border border-ink px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink hover:text-paper"
                  >
                    <Receipt size={13} /> টাকার রশিদ
                  </button>
                  <button
                    type="button"
                    onClick={() => (payingId === a.id ? cancelPay() : startPay(a))}
                    className="flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-ink hover:text-ink"
                  >
                    <Wallet size={13} /> পেমেন্ট নিন
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(a)}
                    className="flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-ink hover:text-ink"
                  >
                    <Pencil size={13} /> সম্পাদনা করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(a)}
                    disabled={busyId === a.id}
                    className="flex items-center gap-1.5 rounded-sm border border-clay/40 px-3 py-1.5 text-xs text-clay hover:bg-clay-soft disabled:opacity-50"
                  >
                    <Trash2 size={13} /> ডিলেট করুন
                  </button>
                  {(!a.status || a.status === "new") && (
                    <>
                      <button
                        type="button"
                        onClick={() => setStatus(a.id, "confirmed")}
                        disabled={busyId === a.id}
                        className="flex items-center gap-1.5 rounded-sm bg-teal-deep px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                      >
                        <Check size={13} /> ভর্তি নিশ্চিত করুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus(a.id, "rejected")}
                        disabled={busyId === a.id}
                        className="flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-clay hover:text-clay disabled:opacity-50"
                      >
                        <X size={13} /> প্রত্যাখ্যান করুন
                      </button>
                    </>
                  )}
                  {a.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => createAccountFrom(a)}
                      className="flex items-center gap-1.5 rounded-sm bg-ink px-3 py-1.5 text-xs font-medium text-paper hover:bg-gold-deep"
                    >
                      <UserPlus size={13} /> লগইন অ্যাকাউন্ট তৈরি করুন
                    </button>
                  )}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>

    {printingApp && (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-2 sm:p-4 print:static print:bg-white print:p-0">
        <div className="fixed right-4 top-4 z-50 flex gap-3 print:hidden">
          <button
            type="button"
            onClick={() => printIsolated("printable-receipt")}
            className="flex items-center gap-2 rounded-sm bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-gold-deep"
          >
            <Printer size={15} /> ভর্তি ফর্ম প্রিন্ট / PDF
          </button>
          <button
            type="button"
            onClick={() => setPrintingApp(null)}
            className="flex items-center gap-2 rounded-sm bg-ink-soft px-4 py-2 text-sm font-medium text-paper hover:opacity-90"
          >
            <XCircle size={15} /> বন্ধ করুন
          </button>
        </div>
        <div className="mx-auto max-w-[210mm] pt-16 print:pt-0">
          <AdmissionReceiptCard
            data={printingApp}
            applicationId={printingApp.id.slice(0, 8).toUpperCase()}
            dateLabel={formatDate(printingApp.submittedAt)}
          />
        </div>
      </div>
    )}
    </>
  );
}
