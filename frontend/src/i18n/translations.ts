import { Language } from '../types';

export interface TranslationStrings {
  hello: string;
  confirmCredit: (name: string, amt: number) => string;
  confirmPay: (name: string, amt: number) => string;
  saved: (name: string, bal: number) => string;
  cancelled: string;
  balance: (name: string, bal: number) => string;
  notFound: (name: string) => string;
  askName: string;
  askAmount: string;
  items: (itemList: string) => string;
  listEmpty: string;
  summary: (credits: number, sumCredits: number, paid: number, total: number, listLen: number) => string;
  sorry: string;
  yesNo: string;
  hints: string[];
  del: (name: string) => string;
  clr: (name: string) => string;
  deleted: (name: string) => string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    hello: "Hello! Tap the mic and tell me what to do.",
    confirmCredit: (n, a) => `₹${a} credit for ${n}. Should I save it?`,
    confirmPay: (n, a) => `₹${a} payment received from ${n}. Should I save it?`,
    saved: (n, b) => `Done. ${n}'s balance is ₹${b}.`,
    cancelled: "Okay, cancelled.",
    balance: (n, b) => `${n} owes ₹${b}.`,
    notFound: (n) => `I couldn't find ${n}.`,
    askName: "Whose account is this?",
    askAmount: "How much amount?",
    items: (i) => `Added ${i} to the purchase list.`,
    listEmpty: "Nothing yet.",
    summary: (n, c, p, t, l) => `Today: ${n} credit entries totalling ₹${c}, ₹${p} received. Total pending ₹${t}. ${l} items on the purchase list.`,
    sorry: "Sorry, I didn't catch that. Please try again.",
    yesNo: "Please say yes or no.",
    hints: [
      "Add 250 credit for Ramesh",
      "Ramesh balance",
      "Add rice and sugar to list",
      "Suresh paid 300",
      "Delete Ramesh credit",
      "Remove Susheel",
      "Daily summary"
    ],
    del: (n) => `Delete ${n} from the list? Say yes to confirm.`,
    clr: (n) => `Clear ${n}'s balance to ₹0? Should I save it?`,
    deleted: (n) => `${n} removed.`
  },
  ta: {
    hello: "வணக்கம்! மைக்கை தட்டி சொல்லுங்கள்.",
    confirmCredit: (n, a) => `${n} கணக்கில் ₹${a} கடன். சேமிக்கட்டுமா?`,
    confirmPay: (n, a) => `${n} இடமிருந்து ₹${a} பணம் பெற்றது. சேமிக்கட்டுமா?`,
    saved: (n, b) => `சேமித்துவிட்டேன். ${n} பாக்கி ₹${b}.`,
    cancelled: "சரி, ரத்து செய்தேன்.",
    balance: (n, b) => `${n} பாக்கி ₹${b}.`,
    notFound: (n) => `${n} என்ற வாடிக்கையாளர் இல்லை.`,
    askName: "யாருடைய கணக்கு?",
    askAmount: "எவ்வளவு தொகை?",
    items: (i) => `${i} பட்டியலில் சேர்த்தேன்.`,
    listEmpty: "இன்னும் எதுவும் இல்லை.",
    summary: (n, c, p, t, l) => `இன்று ${n} கடன் பதிவுகள், மொத்தம் ₹${c}. ₹${p} பெற்றது. மொத்த பாக்கி ₹${t}. வாங்க வேண்டிய பொருட்கள் ${l}.`,
    sorry: "மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள்.",
    yesNo: "ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
    hints: [
      "ரமேஷுக்கு 250 ரூபாய் கடன் சேர்",
      "ரமேஷ் பாக்கி எவ்வளவு",
      "அரிசி சர்க்கரை வேண்டும்",
      "இன்றைய சுருக்கம்"
    ],
    del: (n) => `${n} பெயரை நீக்கட்டுமா?`,
    clr: (n) => `${n} பாக்கியை ₹0 ஆக்கட்டுமா?`,
    deleted: (n) => `${n} நீக்கப்பட்டது.`
  },
  hi: {
    hello: "नमस्ते! माइक दबाकर बोलिए।",
    confirmCredit: (n, a) => `${n} के नाम ₹${a} उधार। सेव करूँ?`,
    confirmPay: (n, a) => `${n} से ₹${a} मिले। सेव करूँ?`,
    saved: (n, b) => `हो गया। ${n} का बकाया ₹${b} है।`,
    cancelled: "ठीक है, रद्द किया।",
    balance: (n, b) => `${n} का बकाया ₹${b} है।`,
    notFound: (n) => `${n} नाम का ग्राहक नहीं मिला।`,
    askName: "किसका खाता है?",
    askAmount: "कितनी रकम?",
    items: (i) => `${i} खरीद सूची में जोड़ दिया।`,
    listEmpty: "अभी कुछ नहीं।",
    summary: (n, c, p, t, l) => `आज ${n} उधार एंट्री, कुल ₹${c}। ₹${p} मिले। कुल बकाया ₹${t}। खरीद सूची में ${l} चीज़ें।`,
    sorry: "माफ़ कीजिए, समझ नहीं आया। फिर से बोलिए।",
    yesNo: "हाँ या नहीं बोलिए।",
    hints: [
      "रमेश के नाम 250 उधार जोड़ो",
      "रमेश का बकाया कितना है",
      "चावल और चीनी चाहिए",
      "आज का सारांश"
    ],
    del: (n) => `${n} को सूची से हटाऊँ?`,
    clr: (n) => `${n} का बकाया ₹0 कर दूँ?`,
    deleted: (n) => `${n} हटा दिया।`
  }
};
