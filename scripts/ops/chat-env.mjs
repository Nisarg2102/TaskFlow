import { randomBytes } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';
if (!existsSync('.env.chat')) {
  const key = randomBytes(32).toString('hex'),
    demo = randomBytes(32).toString('hex');
  writeFileSync(
    '.env.chat',
    `CHAT_LOCAL_SECRET=${key}
CHAT_DEMO_SECRET=${demo}
CHAT_DATABASE_URL=postgresql://postgres:${key}@127.0.0.1:5445/chat_original
DEMO_CHAT_DATABASE_URL=postgresql://postgres:${demo}@127.0.0.1:5446/chat_demo
`,
    { flag: 'wx', mode: 0o600 },
  );
}
