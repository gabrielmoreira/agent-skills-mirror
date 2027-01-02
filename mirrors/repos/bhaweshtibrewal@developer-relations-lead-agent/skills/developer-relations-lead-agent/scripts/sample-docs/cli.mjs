// A tiny invented command line tool, so that run_docs.py has something to run. The docs beside it are one release behind.
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';

const [verb, ...rest] = process.argv.slice(2);
if (verb === 'init') {
  mkdirSync(process.env.POSTBOX_HOME, { recursive: true });
  console.log('box ready');
} else if (verb === 'login' && rest[0] === '--api-key' && rest[1]) {
  console.log('signed in');
} else if (verb === 'login') {
  console.error(`error: unknown option ${rest[0]}. Did you mean --api-key?`);
  process.exit(1);
} else if (verb === 'serve') {
  createServer((req, res) => res.end('message sent\n')).listen(8787, () => console.log('listening on 8787'));
} else {
  console.error('usage: init | login --api-key KEY | serve | invite ADDRESS');
  process.exit(1);
}
