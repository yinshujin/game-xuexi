// Offline-friendly TTS wrapper using Web Speech API (Android WebView & desktop browsers)

class TTSManager {
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public stop(): void {
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors on restricted WebViews
      }
    }
  }

  public speak(text: string, lang: 'en-US' | 'zh-CN' = 'en-US', rate = 0.88): boolean {
    if (!this.enabled || !this.isSupported() || !text.trim()) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      utterance.pitch = lang === 'en-US' ? 1.05 : 1.0;

      const voices = window.speechSynthesis.getVoices();
      const matched = voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
      if (matched) {
        utterance.voice = matched;
      }

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }
}

export const ttsManager = new TTSManager();
