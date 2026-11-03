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

type Replies = {
  intro: string;
  /** Used only when the AI is unavailable; one is picked at random so it never feels canned. */
  dontKnow: string[];
  greetings: string[];
  reported: string;
  placeIntro: (name: string) => string;
};

// Short and friendly, in the student's own language.
export const REPLIES: Record<Lang, Replies> = {
  en: {
    intro: "Here's what I know:",
    dontKnow: ["I don't know that one yet.", "That one's not in my notes yet.", "Hmm, no verified answer for that yet."],
    greetings: [
      'Hey {name}! What do you need on campus today?',
      "Hi! Ask me anything: places, fees, exams, clubs, you name it.",
      'Hello {name}. Lost somewhere on campus? I can help.',
      "Hey there! Library, canteen, bus timings... what's it going to be?",
      'Hi {name}! Fire away, I know a fair bit about SGT.',
    ],
    reported: "Thanks. I've passed your question to the team, and they'll add a verified answer.",
    placeIntro: (name) => `${name} is here:`,
  },
  hinglish: {
    intro: 'Ye raha jawab:',
    dontKnow: ['Ye abhi mujhe nahi pata yaar.', 'Iska jawab abhi mere paas nahi hai.', 'Hmm, ye wala abhi pata nahi.'],
    greetings: [
      'Hey {name}! Bata, campus me kya chahiye aaj?',
      'Hi hi! Library, canteen, fees, bus... kuch bhi poochh.',
      'Aur {name}, kya scene hai? Kuch dhoondh rahe ho?',
      'Hello! Campus ka koi bhi sawaal ho, main hoon na.',
      'Hey! Bol bhai, kya madad karun?',
    ],
    reported: 'Thanks! Tumhara sawal team tak pahunch gaya, woh verified jawab add kar degi.',
    placeIntro: (name) => `${name} yahan hai:`,
  },
  hi: {
    intro: 'यह रहा जवाब:',
    dontKnow: ['यह मुझे अभी नहीं पता।', 'इसका जवाब अभी मेरे पास नहीं है।', 'हम्म, यह अभी पता नहीं है।'],
    greetings: [
      'नमस्ते {name}! कैंपस में क्या जानना है?',
      'हैलो! लाइब्रेरी, कैंटीन, फीस, बस... कुछ भी पूछिए।',
      'नमस्ते! कैंपस से जुड़ा कोई भी सवाल हो, बताइए।',
      'हाय {name}! आज किस चीज़ में मदद करूँ?',
      'नमस्कार! कहाँ जाना है या क्या जानना है?',
    ],
    reported: 'धन्यवाद! आपका सवाल टीम तक पहुँच गया है, वे सही जवाब जोड़ देंगे।',
    placeIntro: (name) => `${name} यहाँ है:`,
  },
};

export const pickOne = <T,>(list: readonly T[], seed = Math.random()) => list[Math.floor(seed * list.length) % list.length];

/** The AI and the greetings may say {name}; it is filled in on the phone, so the name never leaves it. */
export function personalize(text: string, firstName: string): string {
  return firstName ? text.replace(/\{name\}/g, firstName) : text.replace(/[ ,]*\{name\}/g, '');
}
