import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import RequireRoleAuth from "@/components/RequireRoleAuth";
import AdminDocuments from "@/components/AdminDocuments";

export const metadata: Metadata = {
  title: "ডকুমেন্ট | Admin | Uttolon",
  robots: { index: false, follow: false },
};

export default function AdminDocumentsPage() {
  return (
    <RequireRoleAuth role="admin" loginPath="/admin/login">
      <section className="bg-paper-raised">
        <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
          <Link href="/admin/dashboard" className="flex w-fit items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft size={14} /> ড্যাশবোর্ডে ফিরুন
          </Link>
          <h1 className="mt-4 font-display-bn text-2xl text-ink sm:text-3xl">ডকুমেন্ট</h1>
          <p className="mt-2 text-sm text-ink-soft">অভিভাবক/শিক্ষার্থীর জমা দেওয়া কাগজপত্র (জন্ম নিবন্ধন, মার্কশিট, TC...) দেখুন, আর আপনি নিজেও কোনো শিক্ষার্থীর ডকুমেন্ট যোগ করতে পারেন — সে নিজের ড্যাশবোর্ডে দেখবে।</p>
          <div className="mt-8">
            <AdminDocuments />
          </div>
        </div>
      </section>
    </RequireRoleAuth>
  );
}
