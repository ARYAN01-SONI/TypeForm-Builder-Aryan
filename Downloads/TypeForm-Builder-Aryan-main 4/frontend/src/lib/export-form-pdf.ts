import type { FormDetail } from "@/types/api";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportFormAsPdf(form: FormDetail) {
  const questionsHtml = form.questions
    .map((q, idx) => {
      const props = q.properties as Record<string, unknown>;
      const choices = Array.isArray(props?.choices)
        ? (props.choices as { label?: string }[])
            .map((c) => `<li style="margin:5px 0;">☐ ${escapeHtml(String(c?.label ?? ""))}</li>`)
            .join("")
        : "";

      return `
        <div style="border:1px solid #E5E7EB;border-radius:10px;padding:14px 18px;margin-bottom:12px;page-break-inside:avoid;">
          <div style="font-size:15px;font-weight:600;color:#111827;margin-bottom:4px;">
            ${idx + 1}. ${escapeHtml(q.title || "Untitled question")}${q.required ? ' <span style="color:#DC2626;">*</span>' : ""}
          </div>
          ${q.description ? `<p style="margin:0 0 8px 0;font-size:13px;color:#4B5563;">${escapeHtml(q.description)}</p>` : ""}
          ${choices ? `<ul style="list-style:none;padding:0;margin:8px 0 0 0;font-size:13px;color:#374151;">${choices}</ul>` : '<div style="margin-top:10px;border-bottom:1px dashed #D1D5DB;height:20px;"></div>'}
        </div>
      `;
    })
    .join("");

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(form.title)}</title>
  <style>
    @page { margin: 18mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; max-width: 760px; margin: 0 auto; padding: 24px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1 style="margin:0 0 20px 0;padding-bottom:12px;border-bottom:2px solid #111827;font-size:24px;">${escapeHtml(form.title)}</h1>
  ${questionsHtml || '<p style="color:#6B7280;font-size:14px;">No questions added yet.</p>'}
  <script>setTimeout(() => { window.print(); }, 250);</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=900,height=720");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return;
  }

  // Fallback if popup blocked: download printable HTML file
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${form.slug || "form"}-questions.html`;
  a.click();
  URL.revokeObjectURL(url);
}
