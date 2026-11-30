export const DOC_TYPES = [
  "জন্ম নিবন্ধন সনদের কপি",
  "পূর্ববর্তী প্রতিষ্ঠানের মার্কশিট / সনদ",
  "স্থানান্তর সনদ (TC)",
  "অভিভাবকের পরিচয়পত্রের কপি",
  "ছবি",
  "অন্যান্য",
];

export type StudentDoc = {
  id: string;
  studentUid: string;
  studentName: string;
  title: string;
  note: string;
  fileUrl: string;
  uploadedBy: string;
  uploaderRole: "guardian" | "student" | "admin";
  ms: number;
};

export const UPLOADER_LABEL: Record<StudentDoc["uploaderRole"], string> = {
  guardian: "অভিভাবক দিয়েছেন",
  student: "শিক্ষার্থী দিয়েছে",
  admin: "অফিস থেকে",
};

export function mapStudentDoc(id: string, x: Record<string, unknown>): StudentDoc {
  const created = x.createdAt as { toMillis?: () => number } | undefined;
  const role = x.uploaderRole as string;
  return {
    id,
    studentUid: (x.studentUid as string) || "",
    studentName: (x.studentName as string) || "",
    title: (x.title as string) || "",
    note: (x.note as string) || "",
    fileUrl: (x.fileUrl as string) || "",
    uploadedBy: (x.uploadedBy as string) || "",
    uploaderRole: role === "guardian" || role === "student" || role === "admin" ? role : "admin",
    ms: created && typeof created.toMillis === "function" ? created.toMillis() : 0,
  };
}
