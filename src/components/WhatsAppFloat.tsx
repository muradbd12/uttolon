"use client";

import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/lib/useSiteSettings";
import { whatsappDigits } from "@/lib/siteSettings";

// Always-visible "chat with us" button on the public pages (bottom-left, so it never covers the
// book-cart button on the right). The number comes from Admin → সাইট সেটিংস.
export default function WhatsAppFloat() {
  const s = useSiteSettings();
  const number = whatsappDigits(s.whatsapp);
  if (!number) return null;
  const text = encodeURIComponent("আসসালামু আলাইকুম, উত্তোলন সম্পর্কে জানতে চাই।");
  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp-এ মেসেজ করুন"
      className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 print:hidden"
      style={{ background: "#25d366" }}
    >
      <MessageCircle size={20} />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
