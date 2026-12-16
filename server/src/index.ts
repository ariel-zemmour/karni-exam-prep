import { createServer } from 'node:http';
import { join } from 'node:path';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 8787);
const dbPath = process.env.AUTH_DB_PATH ?? join(process.cwd(), 'data', 'db.json');
const outboxPath = process.env.AUTH_OUTBOX_PATH ?? join(process.cwd(), 'data', 'outbox.json');

const app = createApp({ dbPath, outboxPath });
const server = createServer(app);
server.listen(port, '127.0.0.1', () => {
  console.log(`Karni auth server listening on http://127.0.0.1:${port}`);
});
