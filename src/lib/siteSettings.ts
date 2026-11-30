// Site-wide details the admin can change from Admin → সাইট সেটিংস (contact info, social links,
// WhatsApp number, announcement bar). Anything left empty falls back to the defaults below,
// which are the details the site launched with — so nothing breaks if nothing is saved.
export type SiteSettings = {
  address: string; // shown on the website
  addressBn: string; // printed on admission forms and receipts
  phone1: string;
  phone2: string;
  email: string;
  hours: string;
  facebook: string;
  youtube: string;
  whatsapp: string; // digits with country code, e.g. 8801824020933
  announcementOn: boolean;
  announcementText: string;
  announcementLink: string;
  announcementLinkLabel: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  address: "Qatari Tower, College Road, Amishapara, Sonaimuri, Noakhali",
  addressBn: "কাতারী টাওয়ার, কলেজ রোড, আমিশাপাড়া, সোনাইমুড়ী, নোয়াখালী",
  phone1: "01824-020933",
  phone2: "01577-886349",
  email: "info@uttolonbd.com",
  hours: "সকাল ৯টা – রাত ৯টা",
  facebook: "https://www.facebook.com/share/1GjxNBcK3u/",
  youtube: "https://www.youtube.com/@uttolon",
  whatsapp: "8801824020933",
  announcementOn: false,
  announcementText: "",
  announcementLink: "",
  announcementLinkLabel: "",
};

export function mergeSettings(raw: Record<string, unknown> | undefined | null): SiteSettings {
  const out: SiteSettings = { ...DEFAULT_SETTINGS };
  if (!raw) return out;
  (Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]).forEach((k) => {
    const v = raw[k];
    if (k === "announcementOn") out.announcementOn = v === true;
    else if (k.startsWith("announcement")) (out[k] as string) = typeof v === "string" ? v.trim() : "";
    else if (typeof v === "string" && v.trim()) (out[k] as string) = v.trim();
  });
  return out;
}

// "01824-020933" or "+880 1824 020933" -> "8801824020933" for wa.me links
export function whatsappDigits(input: string) {
  let n = input.replace(/\D/g, "");
  if (n.startsWith("01")) n = `88${n}`;
  return n;
}
