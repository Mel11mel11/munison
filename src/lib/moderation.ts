// Conservative first-pass filter. The Supabase RPCs repeat the same checks server-side;
// this copy only gives instant feedback in the form.
export const MAX_TEXT = 280;
export const MIN_TEXT = 3;

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|de|net|org|io|me|ly|app|info)\b)/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(\+?\d[\d\s\-/()]{7,}\d)/;
const HANDLE = /(^|\s)@[a-z0-9_.]{3,}/i;
// Short, deliberately incomplete list; a real launch needs a proper moderation service and human review.
const BLOCKED = [
  'idiot', 'stupid', 'hate you', 'kill', 'nazi', 'fuck', 'shit', 'bitch', 'slut', 'whore', 'arschloch', 'hurensohn',
  'fotze', 'wichser', 'schlampe', 'kys', 'nude', 'sex', 'bitcoin', 'crypto', 'investment', 'paypal', 'onlyfans', 'telegram', 'whatsapp',
];

export type ModerationResult = { ok: true; text: string } | { ok: false; reason: string };

export function moderateText(raw: string): ModerationResult {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (text.length < MIN_TEXT) return { ok: false, reason: 'Please write a few more words.' };
  if (text.length > MAX_TEXT) return { ok: false, reason: `Please keep it under ${MAX_TEXT} characters.` };
  if (LINK.test(text)) return { ok: false, reason: 'Links are not allowed, to keep MUNISON spam-free.' };
  if (EMAIL.test(text) || PHONE.test(text) || HANDLE.test(text)) return { ok: false, reason: 'Please leave out contact details like emails, phone numbers or handles.' };
  const lower = text.toLowerCase();
  if (BLOCKED.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower)))
    return { ok: false, reason: 'This message may not feel kind to everyone. Could you rephrase it?' };
  if (/(.)\1{7,}/.test(text) || /[A-ZÄÖÜ]{12,}/.test(text)) return { ok: false, reason: 'That looks a bit like spam. Could you rephrase it?' };
  return { ok: true, text };
}
