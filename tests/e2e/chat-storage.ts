import { GenericContainer, Wait } from 'testcontainers';
import { resolve } from 'node:path';
export async function temporaryChat(pgPassword: string) {
  const temporary = await new GenericContainer('postgres:18')
    .withEnvironment({
      POSTGRES_DB: 'chat_test',
      POSTGRES_PASSWORD: pgPassword,
    })
    .withTmpFs({ '/var/lib/postgresql': 'rw,size=512m' })
    .withCopyFilesToContainer([
      {
        source: resolve('packages/database/chat/init.sql'),
        target: '/docker-entrypoint-initdb.d/chat.sql',
        // PostgreSQL reads this schema as a non-root user even on private checkouts.
        mode: 0o644,
      },
    ])
    .withExposedPorts(5432)
    .withWaitStrategy(
      Wait.forLogMessage('database system is ready to accept connections', 2),
    )
    .start();
  process.env.TASKFLOW_CHAT_TEST = '1';
  process.env.CHAT_DATABASE_URL =
    'postgresql://postgres:' +
    pgPassword +
    '@127.0.0.1:' +
    temporary.getMappedPort(5432) +
    '/chat_test';
  return temporary;
}
