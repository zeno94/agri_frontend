function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

export function printTable({ title, subtitle = '', meta = [], columns = [], rows = [], footer = '' }) {
  const win = window.open('', '_blank', 'width=960,height=760')
  if (!win) return false

  const metaHtml = meta
    .map((item) => `<span><b>${escapeHtml(item.label)}：</b>${escapeHtml(item.value)}</span>`)
    .join('')
  const headHtml = columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('')
  const bodyHtml = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('')

  win.document.write(`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 32px; color: #1f2937; font: 13px/1.6 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  .subtitle { color: #6b7280; font-size: 12px; }
  .meta { display: flex; flex-wrap: wrap; gap: 6px 22px; margin: 18px 0; padding: 12px 14px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fafafa; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { padding: 8px 9px; border: 1px solid #d1d5db; text-align: left; font-size: 12px; }
  th { background: #f3f4f6; font-weight: 600; }
  td:last-child, th:last-child { text-align: right; }
  .footer { margin-top: 16px; text-align: right; font-size: 16px; font-weight: 700; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="subtitle">${escapeHtml(subtitle)}</div>
  <div class="meta">${metaHtml}</div>
  <table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>
  <div class="footer">${escapeHtml(footer)}</div>
  <script>window.onload = function () { window.focus(); window.print(); };</script>
</body>
</html>`)
  win.document.close()
  return true
}
