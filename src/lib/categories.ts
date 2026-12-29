import type { Category } from "./types";
import { haystack } from "./text";

const RULES: Array<{ category: Category; words: string[] }> = [
  {
    category: "voice_music",
    words: [
      "voice over",
      "voice-over",
      "voiceover",
      "voice actor",
      "voice acting",
      "dubbing",
      "singing",
      "singer",
      "vocal",
      "narrat",
      "audiobook",
      "audio project",
      "music sampling",
    ],
  },
  {
    category: "songwriting",
    words: ["songwrit", "composer", "composition", "music produc", "beat maker", "lyric", "topline"],
  },
  {
    category: "theater",
    words: ["theater", "theatre", "audition", "musical", "workshop", "peta", "repertory", "tanghal"],
  },
  {
    category: "contest_grant",
    words: ["grant", "contest", "competition", "open call", "call for", "fellowship", "award", "prize"],
  },
  {
    category: "creator_platform",
    words: ["ko-fi", "kofi", "patreon", "buy me a coffee", "membership"],
  },
  {
    category: "affiliate_donation",
    words: ["affiliate", "donation", "tip jar", "super thanks"],
  },
  {
    category: "art_design",
    words: [
      "illustrat",
      "artist",
      "artwork",
      "graphic design",
      "designer",
      "concept art",
      "character art",
      "logo",
      "ui/ux",
      "video editor",
      "animator",
    ],
  },
];

function hasWord(text: string, word: string): boolean {
  if (word.length <= 4) {
    return new RegExp(`(?:^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z])`).test(text);
  }
  return text.includes(word);
}

export function inferCategory(title: string, extra = "", fallback: Category = "art_design"): Category {
  const titleText = haystack(title);
  for (const rule of RULES) {
    if (rule.words.some((word) => hasWord(titleText, word))) return rule.category;
  }
  const text = haystack(title, extra);
  for (const rule of RULES) {
    if (rule.words.some((word) => hasWord(text, word))) return rule.category;
  }
  return fallback;
}

export function isCreativeListing(title: string, extra = ""): boolean {
  const titleText = haystack(title);
  if (RULES.some((rule) => rule.words.some((word) => hasWord(titleText, word)))) return true;
  const text = haystack(extra);
  return RULES.some((rule) => rule.category !== "contest_grant" && rule.words.some((word) => hasWord(text, word)));
}
