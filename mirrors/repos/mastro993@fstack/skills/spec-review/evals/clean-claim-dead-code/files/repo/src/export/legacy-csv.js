// Semicolon-separated export with comma decimals.

// rows: [{ day, item, quantity, totalCents }]
export function formatLegacyCsv(rows) {
  return rows
    .map((r) => [r.day, r.item, r.quantity, (r.totalCents / 100).toFixed(2).replace('.', ',')].join(';'))
    .join('\n');
}
