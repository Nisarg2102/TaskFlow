import { describe, it, expect } from 'vitest';
import { chatText, chatSend } from './chat';
describe('CR-004', () => {
  it.each(['', ' \t\n', 'x'.repeat(2001), 'a\0'])(
    'rejects invalid text %#',
    (v) => expect(chatText.safeParse(v).success).toBe(false),
  );
  it('preserves plain text and Unicode', () => {
    for (const v of ['こんにちは\n<script>', '😀'.repeat(2000)])
      expect(chatText.parse(v)).toBe(v);
  });
  it('rejects injected payloads', () => {
    const id = '0193c362-0317-7914-b553-feb7d96e3231';
    for (const extra of [
      { sender: id },
      { file: 'image' },
      { sent: new Date() },
    ])
      expect(
        chatSend.safeParse({ peer: id, retry: id, text: 'body', ...extra })
          .success,
      ).toBe(false);
  });
});
