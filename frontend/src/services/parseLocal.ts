import { Customer, ParseResult } from '../types';

const STOP = new Set((
  "add credit udhaar udhar udhaaru kadan loan due balance how much what is the a an rupees rupee rs rupaye please pannunga panni pannu panunga " +
  "check show tell me my paid payment received owe owes pending evlo evalo evvalavu baaki baki bakaya kitna kitne ku kku ko ka for to from of by and in list put " +
  "today daily summary report innaiku aaj hisab does do did will give gave customer account person " +
  "के का की को नाम है कितना जोड़ो जोड़ बकाया बाकी उधार रुपये रुपए में से आज सारांश मिला मिले दिया " +
  "கடன் சேர் சேர்க்க எவ்வளவு பாக்கி ரூபாய் இன்றைய இன்று சுருக்கம் என்ன பணம் வாங்கினேன் குடுத்தாரு குடுத்தார் பெயர் அழி நீக்கு"
).split(" "));

export function extractAmount(t: string): number | null {
  const kMatch = t.match(/(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);

  const m = t.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/);
  return m ? Math.round(parseFloat(m[0])) : null;
}

export function cleanName(n: string): string {
  n = n.replace(/(?:ுக்கு|க்கு|இடம்|ிடம்)$/u, "");
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : "";
}

export function extractName(text: string): string | null {
  const t = text.replace(/[’']s(?![\p{L}])/giu, "").replace(/[.,!?]/g, " ");
  let m = t.match(/([\p{L}\p{M}]+)\s*-\s*(?:ku|kku|ko|ka)(?![\p{L}\p{M}])/iu)
    || t.match(/([\p{L}\p{M}]+)\s+(?:ko|ku|kku)(?![\p{L}\p{M}])/iu)
    || t.match(/(?<![\p{L}\p{M}])(?:for|to|from|by|of)\s+([\p{L}\p{M}]+)/iu);

  if (m && !STOP.has(m[1].toLowerCase())) return cleanName(m[1]);

  for (const tok of t.split(/\s+/)) {
    if (!tok || /\d/.test(tok)) continue;
    if (STOP.has(tok.toLowerCase())) continue;
    if (!/^[\p{L}\p{M}]+$/u.test(tok)) continue;
    return cleanName(tok);
  }
  return null;
}

export function lev(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return d[a.length][b.length];
}

export function findCustomer(name: string, customers: Customer[]): Customer | null {
  if (!name) return null;
  const n = name.toLowerCase();
  let best: Customer | null = null;
  let bd = 99;

  for (const c of customers) {
    for (const cand of [c.name, ...(c.alias || [])]) {
      const x = cand.toLowerCase();
      let d = lev(x, n);
      if (n.length >= 3 && (x.startsWith(n) || n.startsWith(x))) d = 0;
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
  }
  const limit = n.length >= 5 ? 2 : n.length >= 4 ? 1 : 0;
  return bd <= limit ? best : null;
}

export function splitItems(s: string): string[] {
  return s.split(/\s*(?:,|\band\b|\baur\b|மற்றும்|और)\s*/iu).map((x) => x.trim()).filter(Boolean);
}

export function parseLocal(text: string, customers: Customer[] = []): ParseResult {
  const t = text.toLowerCase().trim();
  const amount = extractAmount(t);
  const out: ParseResult = { intent: "unknown", customer: null, amount, items: [] };

  const DEL = /(delete|remove|clear|azhi|neekku|hatao|hata do|hata|हटाओ|हटा|मिटा|நீக்கு|அழி)/u;
  if (DEL.test(t)) {
    const credit = /(credit|balance|due|pending|udhaar|udhar|kadan|baaki|baki|उधार|बकाया|बाकी|கடன்|பாக்கி)/u.test(t);
    out.intent = credit ? "clear_credit" : "delete_customer";
    out.customer = extractName(text.replace(new RegExp(DEL.source, "giu"), " "));
    return out;
  }

  if (amount == null && /(summary|report|today|daily|innaiku|innikku|aaj|hisab|கணக்கு|हिसाब|सारांश|இன்று|இன்றைய|சுருக்கம்)/u.test(t)) {
    out.intent = "daily_summary";
    return out;
  }

  const m = t.match(/(?:add|put|include)\s+(.+?)\s+(?:to|in|into|on)\s+(?:the\s+|my\s+)?(?:purchase\s+|shopping\s+|buy\s+)?(?:list|cart)/u)
    || t.match(/^(.+?)\s+(?:venum|vendum|வேண்டும்|வேணும்|chahiye|चाहिए)/u)
    || (amount == null ? t.match(/(?:need|buy|order)\s+(.+)/u) : null);

  if (m) {
    out.intent = "add_items";
    out.items = splitItems(m[1]);
    if (out.items.length) return out;
    out.intent = "unknown";
  }

  const isPay = /(paid|payment|received|repaid|returned|vanginen|vaangi|thirumba|kudutharu|bhugtan|jama|mile|जमा|चुकाया|चुकता|मिले|செலுத்|வசூல்|திருப்பி|கொடுத்தார்)/u.test(t);
  const isBal = /(balance|owe|owes|pending|baaki|baki|bakaya|evlo|evalo|evvalavu|kitna|kitne|how much|பாக்கி|எவ்வளவு|बाकी|बकाया|कितना|कितने)/u.test(t);
  const isCred = /(credit|udhaar|udhar|udhaaru|kadan|loan|उधार|उधारी|கடன்|கிரெடிட்)/u.test(t);
  const isAdd = /(add|pannunga|panni|जोड़|சேர்)/u.test(t);

  if (isPay) out.intent = "add_payment";
  else if (isBal && amount == null) out.intent = "check_balance";
  else if (isCred || (amount != null && isAdd) || amount != null) out.intent = "add_credit";
  else return out;

  out.customer = extractName(text);
  if (out.customer && customers.length > 0) {
    const known = findCustomer(out.customer, customers);
    if (known) out.customer = known.name;
  }

  return out;
}
