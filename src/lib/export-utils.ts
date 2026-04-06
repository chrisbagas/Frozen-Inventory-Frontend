/**
 * Shared export utilities for CSV download and PDF print across all pages.
 * All functions write UTF-8 with BOM so Excel opens files correctly.
 */

// ── Types ──────────────────────────────────────────────────────────────────

export type CellAlign = "left" | "right" | "center";

export interface PrintHeader {
  label: string;
  align?: CellAlign;
}

export interface PrintDataRow {
  cells: string[];
  aligns?: CellAlign[];
  /** Render as an indented sub-row (for line items under a parent row) */
  sub?: boolean;
}

export interface PrintFooterRow {
  /** Number of header columns the label cell spans */
  labelColspan: number;
  label: string;
  value: string;
}

export interface PrintOptions {
  title: string;
  subtitle?: string;
  headers: PrintHeader[];
  rows: PrintDataRow[];
  footerRows?: PrintFooterRow[];
}

// ── Shared print stylesheet ────────────────────────────────────────────────

const PRINT_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #111; padding: 20px; }
  .doc-title { font-size: 17px; font-weight: bold; margin-bottom: 2px; }
  .doc-sub { font-size: 10px; color: #666; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; }
  thead th {
    background: #f0f0f0;
    padding: 5px 8px;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    border-bottom: 2px solid #ccc;
    font-weight: bold;
  }
  tbody td { padding: 5px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
  tbody tr.sub-row td { background: #fafafa; color: #555; font-size: 10px; }
  tbody tr.sub-row td:first-child { padding-left: 20px; }
  tbody tr:last-child td { border-bottom: none; }
  tfoot td {
    background: #f0f0f0;
    font-weight: bold;
    border-top: 2px solid #ccc;
    padding: 5px 8px;
  }
  @media print {
    body { padding: 10px; }
    @page { margin: 1cm; }
  }
`;

// ── CSV download ───────────────────────────────────────────────────────────

/**
 * Download a CSV file. Adds UTF-8 BOM so Excel opens it correctly (no garbled characters).
 */
export function downloadCSV(
  headers: string[],
  rows: (string | number | null | undefined)[][],
  filename: string,
): void {
  const escape = (v: string | number | null | undefined) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;

  const lines = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\r\n");

  // \uFEFF = UTF-8 BOM — makes Excel auto-detect UTF-8
  const blob = new Blob(["\uFEFF" + lines], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: filename,
  });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

// ── PDF / print ────────────────────────────────────────────────────────────

/**
 * Open a clean print window with a formatted table.
 * The window auto-prints after a short delay so the browser renders styles first.
 */
export function printTable(opts: PrintOptions): void {
  const { title, subtitle, headers, rows, footerRows } = opts;

  const thHtml = headers
    .map((h) => `<th style="text-align:${h.align ?? "left"}">${h.label}</th>`)
    .join("");

  const rowHtml = rows
    .map((row) => {
      const tdHtml = row.cells
        .map((cell, i) => {
          const align = row.aligns?.[i] ?? headers[i]?.align ?? "left";
          return `<td style="text-align:${align}">${cell}</td>`;
        })
        .join("");
      return `<tr class="${row.sub ? "sub-row" : ""}">${tdHtml}</tr>`;
    })
    .join("");

  const tfootHtml = footerRows?.length
    ? `<tfoot>${footerRows
        .map(
          (fr) =>
            `<tr>
              <td colspan="${fr.labelColspan}" style="text-align:right">${fr.label}</td>
              <td colspan="${headers.length - fr.labelColspan}" style="text-align:right;font-size:12px">${fr.value}</td>
            </tr>`,
        )
        .join("")}</tfoot>`
    : "";

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>${PRINT_STYLES}</style>
</head>
<body>
  <div class="doc-title">${title}</div>
  ${subtitle ? `<div class="doc-sub">${subtitle}</div>` : ""}
  <table>
    <thead><tr>${thHtml}</tr></thead>
    <tbody>${rowHtml}</tbody>
    ${tfootHtml}
  </table>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
    win.close();
  }, 600);
}

// ── Formatters ─────────────────────────────────────────────────────────────

export function fmtIDR(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

export function fmtDate(dateStr: string): { date: string; time: string } {
  const d = new Date(dateStr);
  return {
    date: d.toLocaleDateString("en-CA"),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
}
