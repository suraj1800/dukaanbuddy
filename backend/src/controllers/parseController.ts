import { Request, Response } from 'express';
import { parseUtteranceSchema } from '../validation/schemas';
import { env } from '../config/env';
import { memoryStore } from '../db/prisma';

// Rule-based fallback parser matching index.html logic
function parseLocalFallback(text: string, language: string, customerNames: string[]) {
  const t = text.toLowerCase().trim();
  const digitMatch = t.replace(/(\d),(\d{3})/g, '$1$2').match(/\d+(?:\.\d+)?/);
  const amount = digitMatch ? Math.round(parseFloat(digitMatch[0])) : null;

  // Clear or delete customer
  const delMatch = /(delete|remove|clear|azhi|neekku|hatao|hata do|hata|हटाओ|हटा|நீக்கு|அழி)/u.test(t);
  if (delMatch) {
    const isCredit = /(credit|balance|due|pending|udhaar|udhar|kadan|baaki|baki|उधार|बकाया|கடன்|பாக்கி)/u.test(t);
    return {
      intent: isCredit ? 'clear_credit' : 'delete_customer',
      customer: customerNames.find(c => t.includes(c.toLowerCase())) || customerNames[0] || null,
      amount: 0,
      amountPaise: 0,
      items: [],
      confidence: 0.9,
      needs_clarification: false,
      clarification_question: null
    };
  }

  // Daily summary
  if (amount === null && /(summary|report|today|daily|innaiku|innikku|aaj|hisab|கணக்கு|சுருக்கம்|सारांश)/u.test(t)) {
    return {
      intent: 'daily_summary',
      customer: null,
      amount: null,
      amountPaise: null,
      items: [],
      confidence: 1.0,
      needs_clarification: false,
      clarification_question: null
    };
  }

  // Add items to purchase list
  const itemsMatch = t.match(/(?:add|put|include)\s+(.+?)\s+(?:to|in|into|on)\s+(?:the\s+|my\s+)?(?:purchase\s+|shopping\s+|buy\s+)?(?:list|cart)/u)
    || t.match(/^(.+?)\s+(?:venum|vendum|வேண்டும்|வேணும்|chahiye|चाहिए)/u);
  if (itemsMatch) {
    const rawItems = itemsMatch[1];
    const items = rawItems.split(/\s*(?:,|\band\b|\baur\b|மற்றும்|और)\s*/iu).map(s => s.trim()).filter(Boolean);
    return {
      intent: 'add_items',
      customer: null,
      amount: null,
      amountPaise: null,
      items,
      confidence: 0.95,
      needs_clarification: false,
      clarification_question: null
    };
  }

  // Payment
  const isPay = /(paid|payment|received|repaid|vanginen|vaangi|thirumba|kudutharu|bhugtan|jama|mile|जमा|चुकाया|मिले|கொடுத்தார்)/u.test(t);
  // Balance
  const isBal = /(balance|owe|owes|pending|baaki|baki|bakaya|evlo|evalo|kitna|kitne|how much|பாக்கி|எவ்வளவு|बाकी|बकाया|कितना)/u.test(t);
  // Credit
  const isCred = /(credit|udhaar|udhar|udhaaru|kadan|loan|उधार|கடன்)/u.test(t);
  const isAdd = /(add|pannunga|panni|जोड़|சேர்)/u.test(t);

  let intent = 'unknown';
  if (isPay) intent = 'add_payment';
  else if (isBal && amount === null) intent = 'check_balance';
  else if (isCred || (amount !== null && isAdd) || amount !== null) intent = 'add_credit';

  // Customer matching
  let matchedCustomer: string | null = null;
  for (const c of customerNames) {
    if (t.includes(c.toLowerCase())) {
      matchedCustomer = c;
      break;
    }
  }

  // If no match found among known customers, try extracting word before ku/ko/se
  if (!matchedCustomer) {
    const m = t.match(/([\w\u0B80-\u0BFF\u0900-\u097F]+)\s*(?:-ku|\s+ku|\s+ko|\s+se|\s+for|\s+ke\s+naam)/iu);
    if (m) {
      matchedCustomer = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    }
  }

  let needs_clarification = false;
  let clarification_question: string | null = null;

  if (['add_credit', 'add_payment', 'check_balance'].includes(intent)) {
    if (!matchedCustomer) {
      needs_clarification = true;
      clarification_question = language === 'ta' ? 'யாருடைய கணக்கு?' : language === 'hi' ? 'किसका खाता है?' : 'Whose account is this?';
    } else if (intent !== 'check_balance' && (amount === null || amount <= 0)) {
      needs_clarification = true;
      clarification_question = language === 'ta' ? 'எவ்வளவு தொகை?' : language === 'hi' ? 'कितनी रकम?' : 'How much amount?';
    }
  }

  return {
    intent,
    customer: matchedCustomer,
    amount,
    amountPaise: amount ? amount * 100 : null,
    items: [],
    confidence: 0.9,
    needs_clarification,
    clarification_question
  };
}

export async function parseTranscript(req: Request, res: Response) {
  const { transcript, language, customers } = parseUtteranceSchema.parse(req.body);

  // If no customers provided, populate from shop store
  const customerList = customers.length > 0
    ? customers
    : memoryStore.customers.filter(c => !c.isDeleted).map(c => c.name);

  // Forward to Models Microservice
  const modelsUrl = `${env.MODELS_SERVICE_URL}/parse`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000); // 3 sec timeout

    const response = await fetch(modelsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-API-Key': env.MODELS_SERVICE_API_KEY
      },
      body: JSON.stringify({
        transcript,
        language,
        customers: customerList
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      return res.json(data);
    }
    console.warn(`[ParseProxy] Models service returned HTTP ${response.status}. Using fallback.`);
  } catch (err: any) {
    console.warn(`[ParseProxy] Could not reach models service at ${modelsUrl} (${err.message}). Using local rule fallback.`);
  }

  // Resilient fallback parser
  const fallbackResult = parseLocalFallback(transcript, language, customerList);
  return res.json(fallbackResult);
}
