import { monthSales } from '../sales.js';
import { toCsv } from '../export/csv.js';

export function reportsCsv(req, res) {
  res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8' });
  res.end(toCsv(monthSales()));
}
