// Pure text helpers for Ask Me (no imports, so scripts/selfcheck.ts can run them with plain Node).

export type Lang = 'en' | 'hi' | 'hinglish';

const HINGLISH = /\b(kya|kahan|kahaan|kidhar|kaise|kaisa|kab|kaun|kitna|kitni|hai|hain|ho|hota|hoti|milega|milegi|karna|karein|kare|mein|mai|ka|ki|ke|ko|se|nahi|nhi|bhai|yaar|batao|bata|chahiye|wala|wali)\b/i;

/** Devanagari script means Hindi; common Hindi words in Latin script mean Hinglish; otherwise English. */
export function detectLang(text: string): Lang {
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const hits = words.filter((w) => HINGLISH.test(w)).length;
  return hits >= 1 && hits / Math.max(words.length, 1) >= 0.2 ? 'hinglish' : 'en';
}

/** "hi", "hello bhai", "namaste", "good morning"... a greeting, not a question. */
export function isGreeting(text: string): boolean {
  const t = text.trim().toLowerCase().replace(/[!.?,]+/g, '');
  return t.split(/\s+/).length <= 4 && /^(hi+|hey+|hello+|helo|hlo|hii+|yo|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार|हेलो)( (bhai|yaar|ji|there|sir|ask me))*$/.test(t);
}

/** Removes anything that looks like personal data before a question is saved. The server scrubs again. */
export function scrub(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+/g, '[removed]') // emails
    .replace(/\+?\d[\d\s-]{8,}\d/g, '[removed]') // phone numbers
    .replace(/\b(?=[A-Za-z/-]*\d)[A-Za-z0-9/-]{6,}\b/g, '[removed]') // registration-number-like codes
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
}

type Replies = { intro: string; dontKnow: string; reported: string; greeting: string; placeIntro: (name: string) => string };

// Short and friendly, in the student's own language. No emoji.
export const REPLIES: Record<Lang, Replies> = {
  en: {
    intro: "Here's what I know:",
    dontKnow: "I don't know that yet.",
    reported: "Thanks. I've passed your question to the team, and they'll add a verified answer.",
    greeting: 'Hi! Ask me anything about campus, like "Where is the library?" or "How do I join a club?"',
    placeIntro: (name) => `${name} is here:`,
  },
  hinglish: {
    intro: 'Ye raha jawab:',
    dontKnow: 'Ye abhi mujhe nahi pata.',
    reported: 'Thanks! Tumhara sawal team tak pahunch gaya, woh verified jawab add kar degi.',
    greeting: 'Hi! Campus ke baare me kuch bhi poochho, jaise "library kahan hai" ya "club kaise join karein".',
    placeIntro: (name) => `${name} yahan hai:`,
  },
  hi: {
    intro: 'यह रहा जवाब:',
    dontKnow: 'यह मुझे अभी नहीं पता।',
    reported: 'धन्यवाद! आपका सवाल टीम तक पहुँच गया है, वे सही जवाब जोड़ देंगे।',
    greeting: 'नमस्ते! कैंपस के बारे में कुछ भी पूछिए, जैसे "लाइब्रेरी कहाँ है?"',
    placeIntro: (name) => `${name} यहाँ है:`,
  },
};
