import { Language } from '../../types';
import { SpeechAdapter, SpeechCallbacks } from './SpeechAdapter';

const LOCALES: Record<Language, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN'
};

const SPOKEN_CURRENCY: Record<Language, string> = {
  en: 'rupees',
  ta: 'ரூபாய்',
  hi: 'रुपये'
};

export class WebSpeechAdapter implements SpeechAdapter {
  private currentLang: Language = 'en';
  private recognition: any = null;
  private isListening = false;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
    }
  }

  private loadVoices() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.voices = window.speechSynthesis.getVoices();
    }
  }

  isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!(
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition
    );
  }

  setLanguage(lang: Language): void {
    this.currentLang = lang;
  }

  private pickVoice(locale: string): SpeechSynthesisVoice | null {
    const norm = (l: string) => (l || '').replace('_', '-').toLowerCase();
    const c = norm(locale);
    return (
      this.voices.find(v => norm(v.lang) === c) ||
      this.voices.find(v => norm(v.lang).startsWith(c.split('-')[0])) ||
      null
    );
  }

  private formatSpokenText(text: string, lang: Language): string {
    const word = SPOKEN_CURRENCY[lang] || 'rupees';
    return text.replace(/₹\s?([\d,.]+)/g, (_, n) => `${n} ${word}`);
  }

  async startListening(callbacks: SpeechCallbacks): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      callbacks.onError?.('Voice input is not supported in this browser. Please use Chrome.');
      return false;
    }

    if (!window.isSecureContext) {
      callbacks.onError?.('Microphone requires HTTPS or localhost. Please open over HTTPS.');
      return false;
    }

    this.stopSpeaking();
    if (this.isListening && this.recognition) {
      try {
        this.recognition.abort();
      } catch (_) {}
    }

    try {
      this.recognition = new SR();
      this.recognition.lang = LOCALES[this.currentLang] || 'en-IN';
      this.recognition.interimResults = true;
      this.recognition.continuous = false;
      this.recognition.maxAlternatives = 1;

      let finalText = '';

      this.recognition.onstart = () => {
        this.isListening = true;
        callbacks.onStart?.();
      };

      this.recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalText += res[0].transcript;
          } else {
            interim += res[0].transcript;
          }
        }
        callbacks.onInterimResult?.((finalText + interim) || '…');
      };

      this.recognition.onerror = (event: any) => {
        if (event.error !== 'aborted') {
          callbacks.onError?.(event.error);
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
        callbacks.onEnd?.();
        const trimmed = finalText.trim();
        if (trimmed) {
          callbacks.onFinalResult?.(trimmed);
        }
      };

      this.recognition.start();
      return true;
    } catch (e: any) {
      callbacks.onError?.(e.message || 'Could not start speech recognition');
      return false;
    }
  }

  stopListening(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.abort();
      } catch (_) {}
    }
    this.isListening = false;
  }

  speak(text: string, lang: Language): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return resolve();
      }

      window.speechSynthesis.cancel();

      const spoken = this.formatSpokenText(text, lang);
      const utterance = new SpeechSynthesisUtterance(spoken);
      const locale = LOCALES[lang] || 'en-IN';
      utterance.lang = locale;
      utterance.rate = 0.95;

      const voice = this.pickVoice(locale);
      if (voice) utterance.voice = voice;

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };

      const timer = setTimeout(done, 15000);
      utterance.onend = done;
      utterance.onerror = done;

      window.speechSynthesis.speak(utterance);
    });
  }

  stopSpeaking(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}
