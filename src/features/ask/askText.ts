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

// Kept in step with supabase/functions/ask/prompts.ts (scripts/selfcheck.ts checks both).
const DISTRESS = /(suicide|kill myself|end my life|self.?harm|marna|mar jaun|mar jau|jeena nahi|jina nahi|ragging|harass|bully|threat|unsafe|darr|dar lag|akela|alone|depress|stress|tension|anxiety|pareshan|ro raha|ro rahi|help me|मरना|आत्महत्या|रैगिंग|परेशान|तनाव|डर|अकेला|अकेली)/i;

/** Sadness, stress, ragging, feeling unsafe: never treated as small talk, always pointed to real help. */
export function isDistress(text: string): boolean {
  return DISTRESS.test(text);
}

/** Thanks, "how are you", ok, insults... chat that needs a reply, not a "Tell us this question" button. */
export function isSmallTalk(text: string): boolean {
  const t = text.trim().toLowerCase().replace(/[!.?,]+/g, '');
  return t.split(/\s+/).length <= 6 && /^(thanks?|thank you|thx|ty|shukriya|dhanyavaad|ok+|okay|acha|accha|cool|nice|great|lol|haha+|how are you|how r u|kaise ho|kya haal|kya chal raha|who are you|tum kaun|bye|good night|gn|chutiya|pagal|idiot|stupid|bakwas|bekar|धन्यवाद|शुक्रिया)(\s|$)/.test(t) && !/\b(where|kahan|kidhar|kab|kaise milega|how do|what is|kya hai)\b/.test(t);
}

/** Removes the student's own name if they type it, so it never reaches the AI provider. */
export function stripName(text: string, fullName: string): string {
  const words = fullName.split(/\s+/).filter((w) => w.length >= 3).map((w) => w.replace(/[^\p{L}]/gu, ''));
  const parts = words.filter(Boolean);
  return parts.length ? text.replace(new RegExp(`(?<!\\p{L})(${parts.join('|')})(?!\\p{L})`, 'giu'), '[name]') : text;
}

/** Removes anything that looks like personal data before a question is saved. The server scrubs again. */
export function scrub(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+/g, '[removed]') // emails
    .replace(/\+?\p{Nd}[\p{Nd}\s().-]{8,}\p{Nd}/gu, '[removed]') // phone numbers, any digits, with . ( ) - or spaces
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
  smallTalk: string[];
  /** Built only from verified rows: counselling (SGT website), anti-ragging helpline, 112. */
  distress: string;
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
    smallTalk: ["Anytime! Ask me about campus whenever you need.", 'Happy to help. What else on campus?', 'All good here. Need anything on campus?'],
    distress:
      "I'm sorry you're going through this. Please talk to someone you trust. The Student Counselling Cell is confidential: dsw@sgtuniversity.org. For ragging, call the anti-ragging helpline 1800-180-5522 (24x7). In an emergency, call 112.",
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
    smallTalk: ['Koi baat nahi! Campus ka kuch bhi poochna ho to bata.', 'Mast. Aur kuch campus me?', 'Sab badhiya. Bol, kya madad karun?'],
    distress:
      'Sun, tu akela nahi hai. Kisi bharose wale insaan se baat kar. Student Counselling Cell confidential hai: dsw@sgtuniversity.org. Ragging ho rahi ho to anti-ragging helpline 1800-180-5522 (24x7) pe call kar. Emergency me 112.',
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
    smallTalk: ['कोई बात नहीं! कैंपस का कुछ भी पूछना हो तो बताइए।', 'बढ़िया। कैंपस में और क्या जानना है?', 'सब ठीक है। बताइए, क्या मदद करूँ?'],
    distress:
      'आप अकेले नहीं हैं। किसी भरोसेमंद व्यक्ति से बात करें। स्टूडेंट काउंसलिंग सेल गोपनीय है: dsw@sgtuniversity.org. रैगिंग के लिए एंटी-रैगिंग हेल्पलाइन 1800-180-5522 (24x7) पर कॉल करें। इमरजेंसी में 112.',
    reported: 'धन्यवाद! आपका सवाल टीम तक पहुँच गया है, वे सही जवाब जोड़ देंगे।',
    placeIntro: (name) => `${name} यहाँ है:`,
  },
};

export const pickOne = <T,>(list: readonly T[], seed = Math.random()) => list[Math.floor(seed * list.length) % list.length];

/** The AI and the greetings may say {name}; it is filled in on the phone, so the name never leaves it. */
export function personalize(text: string, firstName: string): string {
  if (firstName) return text.replace(/\{\s*name\s*\}/gi, firstName);
  return text
    .replace(/[ ,]*\{\s*name\s*\}[ ,]*/gi, ' ')
    .replace(/\s+([!?.,])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
