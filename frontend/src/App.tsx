import React, { useState, useEffect, useRef } from 'react';
import { Customer, Language, Message, PendingAction, ParseResult, Transaction } from './types';
import { TRANSLATIONS } from './i18n/translations';
import { WebSpeechAdapter } from './services/speech/WebSpeechAdapter';
import { Header } from './components/Header';
import { MicSection, MicState } from './components/MicSection';
import { Hints } from './components/Hints';
import { ChatSection } from './components/ChatSection';
import { Dashboard } from './components/Dashboard';
import {
  parseWithApi,
  fetchCustomersApi,
  postTransactionApi,
  syncOfflineApi,
  fetchDailySummaryApi
} from './services/api';
import { offlineQueue } from './services/offlineQueue';

// Yes / No regex word matchers
const YES = /\b(yes|yeah|yep|ok|okay|confirm|save|correct|sure|haan|han|haa|ha|aamam|amam|aama|ama|sari|seri|theek|thik|हाँ|हां|ठीक|ஆம்|ஆமாம்|சரி)\b/iu;
const NO = /\b(no|nope|cancel|stop|don't|dont|venda|vendam|vendaam|illa|illai|nahi|nahin|mat|नहीं|नही|रद्द|இல்லை|வேண்டாம்|வேணாம்)\b/iu;

const speechAdapter = new WebSpeechAdapter();

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('kirana.lang') as Language) || 'en';
  });
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [autoListen, setAutoListen] = useState(true);
  const [micState, setMicState] = useState<MicState>('');
  const [liveText, setLiveText] = useState('');
  const [statusText, setStatusText] = useState('Tap the mic and speak');
  const [isError, setIsError] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(offlineQueue.getPendingCount());

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [purchaseList, setPurchaseList] = useState<string[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);

  const pendingRef = useRef<PendingAction | null>(null);

  const t = () => TRANSLATIONS[lang];

  // Initialize data
  useEffect(() => {
    loadCustomers();
    // Network online / offline listeners
    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial greeting
    setMessages([{ id: 'init-msg', who: 'bot', text: TRANSLATIONS[lang].hello, ts: Date.now() }]);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync language with adapter
  useEffect(() => {
    speechAdapter.setLanguage(lang);
    localStorage.setItem('kirana.lang', lang);
  }, [lang]);

  const loadCustomers = async () => {
    const res = await fetchCustomersApi();
    setCustomers(res.customers);
  };

  const triggerSync = async () => {
    const queue = offlineQueue.getQueue();
    if (queue.length > 0) {
      const processed = await syncOfflineApi(queue);
      offlineQueue.clearProcessed(processed);
      setPendingSyncCount(offlineQueue.getPendingCount());
      await loadCustomers();
    }
  };

  const addMsg = (text: string, who: 'bot' | 'user') => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, who, text, ts: Date.now() }]);
  };

  const setStatus = (state: MicState, msg: string, err = false) => {
    setMicState(state);
    setStatusText(msg);
    setIsError(err);
  };

  const idle = () => setStatus('', 'Tap the mic and speak');

  const speakAndSay = async (text: string, listenAfter = false) => {
    addMsg(text, 'bot');
    if (voiceReplies) {
      setStatus('speaking', 'Speaking...');
      await speechAdapter.speak(text, lang);
    }
    idle();
    if (listenAfter && autoListen) {
      setTimeout(() => startListening(), 300);
    }
  };

  const startListening = async () => {
    speechAdapter.stopSpeaking();
    setStatus('listening', 'Listening... speak now');
    setLiveText('…');

    const started = await speechAdapter.startListening({
      onStart: () => {
        setStatus('listening', 'Listening... speak now');
      },
      onInterimResult: (text) => {
        setLiveText(text);
      },
      onFinalResult: (finalText) => {
        setLiveText('');
        handleInput(finalText);
      },
      onError: (err) => {
        setLiveText('');
        setStatus('', `Voice notice: ${err}`, true);
      },
      onEnd: () => {
        setLiveText('');
      }
    });

    if (!started) {
      setStatus('', 'Microphone access failed. Ensure HTTPS or localhost in Chrome.', true);
    }
  };

  const stopAll = () => {
    speechAdapter.stopListening();
    speechAdapter.stopSpeaking();
    pendingRef.current = null;
    setLiveText('');
    setStatus('', 'Stopped.');
  };

  const handleInput = async (text: string) => {
    addMsg(text, 'user');
    setStatus('thinking', 'Thinking...');

    if (pendingRef.current) {
      return handlePending(text);
    }

    const parseResult = await parseWithApi(text, lang, customers);
    return executeIntent(parseResult);
  };

  const handlePending = async (text: string) => {
    const pd = pendingRef.current;
    if (!pd) return;

    // Case 1: Waiting for explicit confirmation (Yes / No)
    if (pd.kind === 'confirm') {
      if (NO.test(text)) {
        pendingRef.current = null;
        return speakAndSay(t().cancelled);
      }
      if (YES.test(text)) {
        pendingRef.current = null;
        return commitAction(pd.action);
      }
      return speakAndSay(t().yesNo, true);
    }

    // Case 2: Slot filling (missing customer name or amount)
    if (pd.kind === 'need') {
      if (pd.field === 'customer') {
        const name = text.trim();
        if (!name) return speakAndSay(t().askName, true);
        pd.action.customer = name.charAt(0).toUpperCase() + name.slice(1);
      } else if (pd.field === 'amount') {
        const amtMatch = text.match(/\d+/);
        if (!amtMatch) return speakAndSay(t().askAmount, true);
        pd.action.amount = parseInt(amtMatch[0], 10);
      }
      pendingRef.current = null;
      return executeIntent(pd.action);
    }
  };

  const executeIntent = async (action: ParseResult) => {
    const tr = t();

    switch (action.intent) {
      case 'delete_customer':
      case 'clear_credit': {
        if (!action.customer) {
          pendingRef.current = { kind: 'need', field: 'customer', action };
          return speakAndSay(tr.askName, true);
        }
        const existing = customers.find(
          (c) => c.name.toLowerCase() === action.customer!.toLowerCase()
        );
        if (!existing) {
          return speakAndSay(tr.notFound(action.customer));
        }
        action.customer = existing.name;
        pendingRef.current = { kind: 'confirm', action };
        const promptText = action.intent === 'delete_customer' ? tr.del(existing.name) : tr.clr(existing.name);
        return speakAndSay(promptText, true);
      }

      case 'add_credit':
      case 'add_payment': {
        if (!action.customer) {
          pendingRef.current = { kind: 'need', field: 'customer', action };
          return speakAndSay(tr.askName, true);
        }
        if (action.amount == null || action.amount <= 0) {
          pendingRef.current = { kind: 'need', field: 'amount', action };
          return speakAndSay(tr.askAmount, true);
        }

        // SAFETY RULE PRESERVED: NEVER save money without explicit confirmation
        pendingRef.current = { kind: 'confirm', action };
        const promptText = action.intent === 'add_credit'
          ? tr.confirmCredit(action.customer, action.amount)
          : tr.confirmPay(action.customer, action.amount);
        return speakAndSay(promptText, true);
      }

      case 'check_balance': {
        if (!action.customer) {
          pendingRef.current = { kind: 'need', field: 'customer', action };
          return speakAndSay(tr.askName, true);
        }
        const existing = customers.find(
          (c) => c.name.toLowerCase() === action.customer!.toLowerCase()
        );
        if (!existing) {
          return speakAndSay(tr.notFound(action.customer));
        }
        return speakAndSay(tr.balance(existing.name, existing.balance));
      }

      case 'add_items': {
        if (!action.items || action.items.length === 0) {
          return speakAndSay(tr.sorry, true);
        }
        setPurchaseList((prev) => {
          const next = [...prev];
          action.items.forEach((item) => {
            if (!next.some((x) => x.toLowerCase() === item.toLowerCase())) {
              next.push(item);
            }
          });
          return next;
        });
        return speakAndSay(tr.items(action.items.join(', ')));
      }

      case 'daily_summary': {
        return handleDailySummary();
      }

      default:
        return speakAndSay(tr.sorry, true);
    }
  };

  const commitAction = async (action: ParseResult) => {
    const tr = t();
    const idempotencyKey = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    if (action.intent === 'delete_customer') {
      setCustomers((prev) => prev.filter((c) => c.name.toLowerCase() !== action.customer!.toLowerCase()));
      await postTransactionApi({
        customerName: action.customer!,
        type: 'clear',
        amount: 0,
        confirmed: true,
        source: 'voice',
        idempotencyKey
      });
      return speakAndSay(tr.deleted(action.customer!));
    }

    if (action.intent === 'clear_credit') {
      setCustomers((prev) =>
        prev.map((c) => (c.name.toLowerCase() === action.customer!.toLowerCase() ? { ...c, balance: 0 } : c))
      );
      await postTransactionApi({
        customerName: action.customer!,
        type: 'clear',
        amount: 0,
        confirmed: true,
        source: 'voice',
        idempotencyKey
      });
      return speakAndSay(tr.saved(action.customer!, 0));
    }

    // add_credit or add_payment
    const amt = action.amount || 0;
    let newBal = 0;

    setCustomers((prev) => {
      let found = false;
      const updated = prev.map((c) => {
        if (c.name.toLowerCase() === action.customer!.toLowerCase()) {
          found = true;
          newBal = action.intent === 'add_credit' ? c.balance + amt : Math.max(0, c.balance - amt);
          return { ...c, balance: newBal };
        }
        return c;
      });

      if (!found) {
        newBal = amt;
        updated.push({
          id: `cust-${Date.now()}`,
          name: action.customer!,
          balance: newBal
        });
      }
      return updated;
    });

    setTransactions((prev) => [
      ...prev,
      {
        ts: Date.now(),
        type: action.intent === 'add_credit' ? 'credit' : 'payment',
        customer: action.customer!,
        amount: amt,
        confirmed: true
      }
    ]);

    await postTransactionApi({
      customerName: action.customer!,
      type: action.intent === 'add_credit' ? 'credit' : 'payment',
      amount: amt,
      confirmed: true,
      source: 'voice',
      idempotencyKey
    });

    setPendingSyncCount(offlineQueue.getPendingCount());
    return speakAndSay(tr.saved(action.customer!, newBal));
  };

  const handleDailySummary = async () => {
    const tr = t();
    const serverSummary = await fetchDailySummaryApi();

    if (serverSummary && serverSummary.success) {
      return speakAndSay(
        tr.summary(
          serverSummary.creditCount,
          serverSummary.creditTotalRupees,
          serverSummary.paymentTotalRupees,
          serverSummary.totalStoreOutstandingRupees,
          purchaseList.length
        )
      );
    }

    // Local client transaction fallback calculation
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const today = transactions.filter((x) => x.ts >= start.getTime());
    const credits = today.filter((x) => x.type === 'credit');
    const creditSum = credits.reduce((sum, x) => sum + x.amount, 0);
    const paidSum = today.filter((x) => x.type === 'payment').reduce((sum, x) => sum + x.amount, 0);
    const totalPending = customers.reduce((sum, c) => sum + c.balance, 0);

    return speakAndSay(tr.summary(credits.length, creditSum, paidSum, totalPending, purchaseList.length));
  };

  const handleClearCustomerCredit = (c: Customer) => {
    if (window.confirm(`Clear ${c.name}'s credit to ₹0?`)) {
      setCustomers((prev) => prev.map((x) => (x.id === c.id ? { ...x, balance: 0 } : x)));
      postTransactionApi({
        customerName: c.name,
        type: 'clear',
        amount: 0,
        confirmed: true,
        source: 'typed',
        idempotencyKey: `clear-${Date.now()}-${c.id}`
      });
    }
  };

  const handleDeleteCustomer = (c: Customer) => {
    if (window.confirm(`Delete ${c.name}?`)) {
      setCustomers((prev) => prev.filter((x) => x.id !== c.id));
    }
  };

  const handleResetDemoData = () => {
    if (window.confirm('Reset all demo data?')) {
      setCustomers([
        { id: 'cust-1', name: 'Ramesh', balance: 500, alias: ['ரமேஷ்', 'रमेश'] },
        { id: 'cust-2', name: 'Suresh', balance: 1200, alias: ['சுரேஷ்', 'सुरेश'] },
        { id: 'cust-3', name: 'Lakshmi', balance: 0, alias: ['லட்சுமி', 'लक्ष्मी'] }
      ]);
      setPurchaseList([]);
      setTransactions([]);
    }
  };

  const totalPending = customers.reduce((s, c) => s + c.balance, 0);

  return (
    <main className="w-full">
      <Header
        language={lang}
        onLanguageChange={(newLang) => {
          stopAll();
          setLang(newLang);
          setMessages([{ id: `${Date.now()}`, who: 'bot', text: TRANSLATIONS[newLang].hello, ts: Date.now() }]);
        }}
        voiceReplies={voiceReplies}
        onVoiceRepliesChange={setVoiceReplies}
        autoListen={autoListen}
        onAutoListenChange={setAutoListen}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
      />

      <MicSection
        micState={micState}
        onMicClick={() => {
          if (micState === 'listening') {
            speechAdapter.stopListening();
            setStatus('', 'Tap the mic and speak');
          } else {
            startListening();
          }
        }}
        liveText={liveText}
        statusText={statusText}
        isError={isError}
      />

      <Hints hints={t().hints} onHintClick={handleInput} />

      <ChatSection
        messages={messages}
        onSubmitText={handleInput}
        onStop={stopAll}
        onClear={() => {
          setMessages([{ id: `${Date.now()}`, who: 'bot', text: t().hello, ts: Date.now() }]);
        }}
      />

      <Dashboard
        customers={customers}
        purchaseList={purchaseList}
        totalPending={totalPending}
        onClearCustomerCredit={handleClearCustomerCredit}
        onDeleteCustomer={handleDeleteCustomer}
        onRemovePurchaseItem={(idx) => {
          setPurchaseList((prev) => prev.filter((_, i) => i !== idx));
        }}
        onResetDemoData={handleResetDemoData}
        onRequestDailySummary={handleDailySummary}
      />
    </main>
  );
};
export default App;
