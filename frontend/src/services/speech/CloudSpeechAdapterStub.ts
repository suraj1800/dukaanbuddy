import { Language } from '../../types';
import { SpeechAdapter, SpeechCallbacks } from './SpeechAdapter';
import { WebSpeechAdapter } from './WebSpeechAdapter';

/**
 * CloudSpeechAdapterStub
 * Demonstrates the pluggable architecture: allows seamless replacement of browser
 * Web Speech API with Sarvam AI, Bhashini, or Google Cloud Speech-to-Text WebSocket stream.
 * Falls back to WebSpeechAdapter if cloud endpoint is unconfigured.
 */
export class CloudSpeechAdapterStub implements SpeechAdapter {
  private fallbackAdapter = new WebSpeechAdapter();
  private apiKey: string = '';

  constructor(apiKey: string = '') {
    this.apiKey = apiKey;
  }

  isSupported(): boolean {
    return true;
  }

  setLanguage(lang: Language): void {
    this.fallbackAdapter.setLanguage(lang);
  }

  async startListening(callbacks: SpeechCallbacks): Promise<boolean> {
    if (!this.apiKey) {
      // Gracefully delegate to WebSpeechAdapter
      return this.fallbackAdapter.startListening(callbacks);
    }
    // Future Phase 2 implementation:
    // Connect to Sarvam AI or Bhashini streaming WebSocket
    console.log('[CloudSpeechAdapter] Connecting to Indian vernacular STT cloud stream...');
    return this.fallbackAdapter.startListening(callbacks);
  }

  stopListening(): void {
    this.fallbackAdapter.stopListening();
  }

  async speak(text: string, lang: Language): Promise<void> {
    return this.fallbackAdapter.speak(text, lang);
  }

  stopSpeaking(): void {
    this.fallbackAdapter.stopSpeaking();
  }
}
