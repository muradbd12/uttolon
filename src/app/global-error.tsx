"use client";

// Last-resort error page (used only if the whole page frame itself fails). It carries its own
// styles because the site's stylesheet may not have loaded in that situation.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="bn">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fbfbf7", color: "#14213b" }}>
        <div style={{ maxWidth: 520, margin: "0 auto", padding: "96px 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: 0 }}>একটু গোলমাল হয়ে গেছে</h1>
          <p style={{ marginTop: 16, lineHeight: 1.7, color: "#4b5566" }}>
            সাইটটা এই মুহূর্তে খোলা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 24, background: "#14213b", color: "#fff", border: 0, padding: "12px 24px", fontSize: 15, cursor: "pointer" }}
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </body>
    </html>
  );
}
