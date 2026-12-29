export type XmlItem = Record<string, string>;

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function tagValue(block: string, tag: string): string {
  const pattern = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i");
  const match = block.match(pattern);
  return match ? decode(match[1]) : "";
}

function attrValue(block: string, tag: string, attr: string): string {
  const pattern = new RegExp(`<${tag}([^>]*)/?>`, "i");
  const match = block.match(pattern);
  if (!match) return "";
  const attrMatch = match[1].match(new RegExp(`${attr}\\s*=\\s*["']([^"']+)["']`, "i"));
  return attrMatch ? decode(attrMatch[1]) : "";
}

export function parseRssItems(xml: string): XmlItem[] {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  return blocks.map((block) => ({
    title: tagValue(block, "title"),
    link: tagValue(block, "link") || attrValue(block, "link", "href"),
    guid: tagValue(block, "guid"),
    description: tagValue(block, "description") || tagValue(block, "content:encoded"),
    pubDate: tagValue(block, "pubDate") || tagValue(block, "dc:date"),
    category: tagValue(block, "category"),
    region: tagValue(block, "region"),
    country: tagValue(block, "country"),
    type: tagValue(block, "type"),
    skills: tagValue(block, "skills"),
  }));
}

export function parseAtomEntries(xml: string): XmlItem[] {
  const blocks = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map((block) => ({
    title: tagValue(block, "title"),
    link: attrValue(block, "link", "href") || tagValue(block, "link"),
    guid: tagValue(block, "id"),
    description: tagValue(block, "summary") || tagValue(block, "content"),
    pubDate: tagValue(block, "updated") || tagValue(block, "published"),
    category: tagValue(block, "category"),
    region: "",
    country: "",
    type: "",
    skills: "",
  }));
}
