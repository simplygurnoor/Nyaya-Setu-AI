import { useEffect, useRef } from "react";

function safeFilename(title: string, ext: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return `nyayasetu_${slug || "legal_draft"}.${ext}`;
}

export function downloadDraftAsTxt(title: string, draftText: string): void {
  const blob = new Blob([draftText], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeFilename(title, "txt");
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadDraftAsDoc(
  title: string,
  verdict: string,
  draftText: string,
  istTimestamp: string
): void {
  const escaped = draftText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #0F172A; line-height: 1.55; margin: 36px; }
  .header { text-align: center; border-bottom: 2px solid #0F172A; padding-bottom: 12px; margin-bottom: 18px; }
  .motto { font-size: 12pt; font-weight: bold; color: #B45309; margin-bottom: 4px; }
  .title { font-size: 15pt; font-weight: bold; margin: 4px 0; }
  .meta { font-size: 9.5pt; color: #475569; }
  .verdict { font-size: 10pt; font-weight: bold; color: #065F46; margin: 10px 0 14px; }
  pre { font-family: "Courier New", monospace; font-size: 10pt; white-space: pre-wrap; background: #F8FAFC; border: 1px solid #CBD5E1; padding: 14px; }
</style>
</head>
<body>
  <div class="header">
    <div class="motto">सत्यमेव जयते · NyayaSetu AI Civic Legal Helpdesk</div>
    <div class="title">${title}</div>
    <div class="meta">Generated on: ${istTimestamp}</div>
  </div>
  <div class="verdict">${verdict}</div>
  <pre>${escaped}</pre>
</body>
</html>`;

  const blob = new Blob(["\ufeff", html], {
    type: "application/msword;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeFilename(title, "doc");
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildWhatsAppShareUrl(title: string, text: string): string {
  const snippet = text.length > 1400 ? `${text.slice(0, 1400)}\n...\n(Generated via NyayaSetu AI)` : text;
  const full = `*NyayaSetu AI — ${title}*\nसत्यमेव जयते\n\n${snippet}`;
  return `https://wa.me/?text=${encodeURIComponent(full)}`;
}

/**
 * Enables effortless horizontal trackpad / mouse-wheel & drag finger-scroll
 * on horizontal card strips & filter bars for laptop and touch users.
 */
export function useHorizontalScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      // Only translate vertical wheel into horizontal when hovering strip without pinch zoom
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.ctrlKey) {
        const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
        const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
        if (!atStart && !atEnd) {
          e.preventDefault();
          el.scrollLeft += e.deltaY;
        }
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return ref;
}
