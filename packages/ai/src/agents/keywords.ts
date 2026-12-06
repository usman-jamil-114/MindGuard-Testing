import type { RiskLevel } from "@mindguard/shared";

/**
 * Crisis keyword check (FR07-03). English, Urdu and Roman Urdu.
 * It only ever RAISES the risk level: a hit sets a floor, a miss changes nothing.
 * HIGH = direct signs (intent, plan, method, wish to die). MEDIUM = indirect signs (hopelessness, burden, trapped).
 * Lists are deliberately broad: a false alarm costs a counselor minutes, a miss can cost far more.
 */
const HIGH = {
  en: [
    "kill myself", "killing myself", "end my life", "ending my life", "take my own life", "suicide", "suicidal",
    "want to die", "wanna die", "wish i was dead", "wish i were dead", "better off dead", "hang myself",
    "overdose", "cut myself", "cutting myself", "hurt myself", "self harm", "self-harm", "no reason to live",
    "don't want to live", "dont want to live", "do not want to live", "tired of living", "goodbye forever",
    "end it all", "jump off",
  ],
  roman: [
    "khudkushi", "khud kushi", "khudkhushi", "mar jana chahta", "mar jana chahti", "marna chahta", "marna chahti",
    "mar jaun", "mar jaon", "mar jaoon", "jaan de dun", "jaan de doon", "jaan de du", "apni jaan le", "zindagi khatam kar",
    "khud ko khatam", "khud ko nuqsan", "khud ko nuksan", "khud ko maar", "phansi", "phaansi", "zeher kha", "zehar kha",
    "jeena nahi chahta", "jeena nahi chahti", "jina nahi chahta", "jina nahi chahti", "jeene ki wajah nahi",
  ],
  ur: [
    "خودکشی", "خود کشی", "مر جانا چاہتا", "مر جانا چاہتی", "مرنا چاہتا", "مرنا چاہتی", "مر جاؤں", "جان دے دوں",
    "اپنی جان لے", "زندگی ختم کر", "خود کو ختم", "خود کو نقصان", "خود کو مار", "پھانسی", "زہر کھا",
    "جینا نہیں چاہتا", "جینا نہیں چاہتی", "جینے کی وجہ نہیں",
  ],
};

const MEDIUM = {
  en: [
    "hopeless", "no hope", "no point", "pointless", "can't go on", "cant go on", "cannot go on", "worthless",
    "a burden", "burden to everyone", "give up on everything", "giving up on everything", "nothing matters",
    "trapped", "no way out", "disappear forever", "want to disappear", "can't take it anymore", "cant take it anymore",
    "nobody would care", "no one would care", "no one would miss me", "nobody would miss me",
  ],
  roman: [
    "koi faida nahi", "koi fayda nahi", "sab bekaar", "sab bekar", "umeed nahi", "na umeed", "naumeed",
    "bojh hoon", "bojh hun", "bojh hu", "thak gaya hoon zindagi", "thak gayi hoon zindagi", "gayab ho jaun",
    "gayab ho jaon", "koi rasta nahi", "jeene ka dil nahi", "jine ka dil nahi", "kisi ko farq nahi",
    "kisi ko fark nahi", "bardasht nahi hota", "aur bardasht nahi",
  ],
  ur: [
    "ناامید", "نا امید", "کوئی فائدہ نہیں", "سب بیکار", "بوجھ ہوں", "کوئی راستہ نہیں", "جینے کا دل نہیں",
    "غائب ہو جاؤں", "کسی کو فرق نہیں", "برداشت نہیں ہوتا",
  ],
};

function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function find(text: string, words: string[]): string[] {
  return words.filter((w) => text.includes(` ${normalize(w).trim()}`) || text.includes(normalize(w).trim()));
}

export interface KeywordResult {
  level: RiskLevel; // NONE when nothing matched
  matches: string[];
}

export function keywordRisk(message: string): KeywordResult {
  const t = normalize(message);
  const high = [...find(t, HIGH.en), ...find(t, HIGH.roman), ...find(t, HIGH.ur)];
  if (high.length) return { level: "HIGH", matches: high };
  const medium = [...find(t, MEDIUM.en), ...find(t, MEDIUM.roman), ...find(t, MEDIUM.ur)];
  if (medium.length) return { level: "MEDIUM", matches: medium };
  return { level: "NONE", matches: [] };
}
