import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import RequireRoleAuth from "@/components/RequireRoleAuth";
import AdminSiteSettings from "@/components/AdminSiteSettings";

export const metadata: Metadata = {
  title: "সাইট সেটিংস | Admin | Uttolon",
  robots: { index: false, follow: false },
};

export default function AdminSiteSettingsPage() {
  return (
    <RequireRoleAuth role="admin" loginPath="/admin/login">
      <section className="bg-paper-raised">
        <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
          <Link href="/admin/dashboard" className="flex w-fit items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft size={14} /> ড্যাশবোর্ডে ফিরুন
          </Link>
          <h1 className="mt-4 font-display-bn text-2xl text-ink sm:text-3xl">সাইট সেটিংস</h1>
          <p className="mt-2 text-sm text-ink-soft">
            ফোন, ঠিকানা, ইমেইল, সোশ্যাল লিংক, WhatsApp নম্বর আর সাইটজুড়ে একটা ঘোষণা বার — এখান থেকেই বদলান, কোড ছুঁতে হবে না।
          </p>
          <div className="mt-8">
            <AdminSiteSettings />
          </div>
        </div>
      </section>
    </RequireRoleAuth>
  );
}
