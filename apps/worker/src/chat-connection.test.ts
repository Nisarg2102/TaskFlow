import { test, expect } from 'vitest';
import { chatConnection } from '@tasky/database';
test('remote chat is restricted to a distinct pinned TLS endpoint', () => {
  const host = 'ep-chat.example.neon.tech';
  const env = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://ep-main-pooler.example.neon.tech/tasks',
    CHAT_DATABASE_HOST: host,
    CHAT_DATABASE_URL:
      'postgres://test:test@' + host + '/chat_original?sslmode=verify-full',
  };
  expect(chatConnection(env)).toBe(env.CHAT_DATABASE_URL);
  for (const url of [
    env.CHAT_DATABASE_URL.replace('verify-full', 'disable'),
    env.CHAT_DATABASE_URL.replace(host, 'other.neon.tech'),
    env.CHAT_DATABASE_URL.replace('chat_original', 'tasks'),
    'postgres://127.0.0.1:5445/chat_original',
  ])
    expect(() => chatConnection({ ...env, CHAT_DATABASE_URL: url })).toThrow();
  expect(() =>
    chatConnection({
      ...env,
      DATABASE_URL: 'postgres://ep-chat-pooler.example.neon.tech/tasks',
    }),
  ).toThrow();
});
