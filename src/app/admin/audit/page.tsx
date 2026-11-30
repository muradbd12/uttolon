import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import RequireRoleAuth from "@/components/RequireRoleAuth";
import AdminAuditLog from "@/components/AdminAuditLog";

export const metadata: Metadata = {
  title: "অডিট লগ | Admin | Uttolon",
  robots: { index: false, follow: false },
};

export default function AdminAuditPage() {
  return (
    <RequireRoleAuth role="admin" loginPath="/admin/login">
      <section className="bg-paper-raised">
        <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
          <Link href="/admin/dashboard" className="flex w-fit items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft size={14} /> ড্যাশবোর্ডে ফিরুন
          </Link>
          <h1 className="mt-4 font-display-bn text-2xl text-ink sm:text-3xl">অডিট লগ</h1>
          <p className="mt-2 text-sm text-ink-soft">কে কখন কী করেছে — পেমেন্ট নেওয়া, ফি বদলানো, আবেদন বা সনদ মুছে ফেলা, নতুন অ্যাকাউন্ট, টেস্ট মোছা, ব্যাকআপ নেওয়া ইত্যাদি। এন্ট্রি বদলানো বা মোছা যায় না।</p>
          <div className="mt-8">
            <AdminAuditLog />
          </div>
        </div>
      </section>
    </RequireRoleAuth>
  );
}
