import { z } from 'zod';
const id = z
  .string()
  .uuid()
  .transform((value) => value.toLowerCase());
export const chatText = z
  .string()
  .refine(
    (v) => !!v.trim() && !v.includes('\0') && Array.from(v).length <= 2000,
    'Enter 1 to 2,000 characters.',
  );
export const chatSend = z
  .object({ peer: id, text: chatText, retry: id })
  .strict();
export const chatRead = z
  .object({ peer: id, ids: z.array(id).min(1).max(100) })
  .strict();
export const chatHistory = z
  .object({ peer: id, before: id.optional() })
  .strict();
export const chatSearch = z
  .object({ search: z.string().max(100).optional() })
  .strict();
const person = z.object({
  id,
  fullName: z.string(),
  role: z.enum(['ADMIN', 'HEAD', 'HOD', 'MEMBER']),
});
export const chatDirectory = z.array(person);
export const chatMessage = z.object({
  id,
  sender: id,
  text: z.string(),
  sent: z.string(),
  expires: z.string(),
  seen: z.string().nullable(),
});
export const chatPage = z.object({
  now: z.string(),
  employee: person,
  messages: z.array(chatMessage),
});
const counts = person.extend({ unread: z.array(z.string()) });
export const chatSummary = z.object({
  now: z.string(),
  items: z.array(counts),
});
export const chatRecent = z.object({
  now: z.string(),
  items: z.array(
    counts.extend({
      preview: z.string(),
      sent: z.string(),
      expires: z.string(),
    }),
  ),
});
export const chatAck = z.object({ ok: z.boolean() });
export type ChatPerson = z.infer<typeof person>;
export type ChatMessage = z.infer<typeof chatMessage>;
