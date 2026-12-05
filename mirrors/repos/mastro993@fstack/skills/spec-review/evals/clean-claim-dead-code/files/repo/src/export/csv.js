const quote = (v) => `"${String(v).replaceAll('"', '""')}"`;

// RFC 4180 CSV with a header row.
export function toCsv(rows) {
  const header = 'day,item,quantity,total';
  const lines = rows.map((r) => [r.day, quote(r.item), r.quantity, (r.totalCents / 100).toFixed(2)].join(','));
  return [header, ...lines].join('\r\n') + '\r\n';
}
