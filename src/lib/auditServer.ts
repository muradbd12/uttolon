import { FieldValue, type Firestore } from "firebase-admin/firestore";
import type { AuditArea } from "./audit";

// Server-side audit entry (used by routes that create accounts and certificates).
export async function logAuditServer(
  db: Firestore,
  entry: { area: AuditArea; action: string; actorUid: string; actorEmail?: string; actorName?: string }
) {
  try {
    await db.collection("auditLogs").add({
      area: entry.area,
      action: entry.action.slice(0, 300),
      actorUid: entry.actorUid,
      actorEmail: entry.actorEmail || "",
      actorName: entry.actorName || "",
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error("[audit] could not write log entry:", err);
  }
}
