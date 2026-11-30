import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "./firebase";

// Audit log: who did what and when. Entries are written from the browser by logged-in
// admins/teachers (rules allow create only — nobody can edit or delete a log entry) and
// from the server for account/certificate creation. Logging must NEVER break the real
// action, so every failure is swallowed.
export type AuditArea =
  | "admission"
  | "payment"
  | "fee"
  | "user"
  | "program"
  | "certificate"
  | "quiz"
  | "document"
  | "backup"
  | "other";

export const AUDIT_AREAS: Record<AuditArea, string> = {
  admission: "ভর্তি আবেদন",
  payment: "পেমেন্ট",
  fee: "ফি",
  user: "ইউজার",
  program: "প্রোগ্রাম",
  certificate: "সনদ",
  quiz: "টেস্ট",
  document: "ডকুমেন্ট",
  backup: "ব্যাকআপ",
  other: "অন্যান্য",
};

export function logAudit(area: AuditArea, action: string): void {
  try {
    const u = getFirebaseAuth().currentUser;
    if (!u) return;
    void addDoc(collection(getFirebaseDb(), "auditLogs"), {
      area,
      action: action.slice(0, 300),
      actorUid: u.uid,
      actorEmail: u.email || "",
      actorName: u.displayName || "",
      createdAt: serverTimestamp(),
    }).catch(() => {});
  } catch {
    // never let logging break the action
  }
}
