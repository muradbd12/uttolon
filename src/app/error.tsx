"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCcw } from "lucide-react";

// Shown if a page crashes unexpectedly — a calm message instead of a blank/technical screen.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="bg-paper-raised">
      <div className="mx-auto max-w-xl px-5 py-24 text-center sm:py-32">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-gold-deep">Something went wrong</p>
        <h1 className="mt-3 font-display-bn text-3xl text-ink sm:text-4xl">একটু গোলমাল হয়ে গেছে</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
          পেজটা এই মুহূর্তে দেখানো যাচ্ছে না। আবার চেষ্টা করুন — না হলে একটু পরে আসুন বা আমাদের সাথে যোগাযোগ করুন।
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-2 rounded-sm bg-ink px-6 py-3 text-sm font-medium text-paper hover:bg-gold-deep"
          >
            <RefreshCcw size={15} /> আবার চেষ্টা করুন
          </button>
          <Link href="/" className="rounded-sm border border-ink/25 px-6 py-3 text-sm font-medium text-ink hover:border-ink">
            হোমপেজে যান
          </Link>
          <Link href="/contact" className="text-sm text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            যোগাযোগ
          </Link>
        </div>
      </div>
    </section>
  );
}
