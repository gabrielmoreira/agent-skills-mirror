import { createServer } from 'node:http';
import { reportsCsv } from './routes/reports.js';

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/reports.csv') return reportsCsv(req, res);
  res.writeHead(404).end();
});

server.listen(Number(process.env.PORT ?? 3000));
