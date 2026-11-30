import { Language } from '../../types';

export interface SpeechCallbacks {
  onStart?: () => void;
  onInterimResult?: (interim: string) => void;
  onFinalResult?: (transcript: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

export interface SpeechAdapter {
  isSupported(): boolean;
  setLanguage(lang: Language): void;
  startListening(callbacks: SpeechCallbacks): Promise<boolean>;
  stopListening(): void;
  speak(text: string, lang: Language): Promise<void>;
  stopSpeaking(): void;
}
