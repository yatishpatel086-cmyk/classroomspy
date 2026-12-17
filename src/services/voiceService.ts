import type { Language } from '../types/classroom';

export interface VoicePlaybackResult {
  deliveryMethod: 'gemini_tts' | 'browser_speech';
  error?: string;
}

let activeAudioElement: HTMLAudioElement | null = null;
let geminiTtsCooldownUntil = 0;
const clientAudioCache = new Map<string, { audioBase64: string; mimeType: string }>();

export function stopActiveAnnouncementAudio() {
  if (activeAudioElement) {
    activeAudioElement.onended = null;
    activeAudioElement.onerror = null;
    activeAudioElement.pause();
    activeAudioElement.src = '';
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function playEncodedAudio(audioBase64: string, mimeType: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
    activeAudioElement = audio;

    let settled = false;
    const finish = (cb: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      cb();
    };

    const safetyTimer = window.setTimeout(() => finish(resolve), 20_000);
    audio.onended = () => finish(resolve);
    audio.onerror = () => finish(() => reject(new Error('Audio element playback failed')));

    audio.play().catch((err) => {
      finish(() => reject(err));
    });
  });
}

export async function speakWithGeminiOrBrowser(
  text: string,
  language: Language,
  preferBrowserSpeech: boolean
): Promise<VoicePlaybackResult> {
  stopActiveAnnouncementAudio();

  const cleanText = text.trim();
  if (!cleanText) {
    return { deliveryMethod: 'browser_speech' };
  }

  const cacheKey = `${language}:${cleanText}`;
  const localClip = clientAudioCache.get(cacheKey);
  if (!preferBrowserSpeech && localClip) {
    try {
      await playEncodedAudio(localClip.audioBase64, localClip.mimeType);
      return { deliveryMethod: 'gemini_tts' };
    } catch {
      // Fall through to browser speech
    }
  }

  if (!preferBrowserSpeech && Date.now() >= geminiTtsCooldownUntil) {
    try {
      const response = await fetch('/api/voice/announce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, language }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          audioBase64?: string;
          mimeType?: string;
          rateLimited?: boolean;
          retryAfterMs?: number;
          fallback?: string;
        };

        if (data.rateLimited) {
          geminiTtsCooldownUntil =
            Date.now() + (data.retryAfterMs && data.retryAfterMs > 0 ? data.retryAfterMs : 3_600_000);
        } else if (data.audioBase64) {
          const mimeType = data.mimeType || 'audio/wav';
          if (clientAudioCache.size >= 40) {
            const firstKey = clientAudioCache.keys().next().value;
            if (firstKey) clientAudioCache.delete(firstKey);
          }
          clientAudioCache.set(cacheKey, { audioBase64: data.audioBase64, mimeType });
          await playEncodedAudio(data.audioBase64, mimeType);
          return { deliveryMethod: 'gemini_tts' };
        }
      } else if (response.status === 429) {
        geminiTtsCooldownUntil = Date.now() + 3_600_000;
      }
    } catch {
      // Fall through cleanly to browser speech synthesis
    }
  }

  return speakWithBrowserSynthesis(cleanText, language);
}

function getVoicesWithWait(): Promise<SpeechSynthesisVoice[]> {
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let resolved = false;
    const done = () => {
      if (resolved) return;
      resolved = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', done);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', done);
    window.setTimeout(done, 250);
  });
}

export async function speakWithBrowserSynthesis(
  text: string,
  language: Language
): Promise<VoicePlaybackResult> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      deliveryMethod: 'browser_speech',
      error: 'Speech synthesis is not supported in this browser.',
    };
  }

  const voices = await getVoicesWithWait();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (res: VoicePlaybackResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      resolve(res);
    };

    const safetyTimer = window.setTimeout(
      () => finish({ deliveryMethod: 'browser_speech' }),
      15_000
    );

    try {
      window.speechSynthesis.resume?.();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetPrefix = language === 'gu' ? 'gu' : language === 'hi' ? 'hi' : 'en';
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith(`${targetPrefix}-in`)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.lang = language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 0.94;
      utterance.pitch = 1.0;

      utterance.onend = () => finish({ deliveryMethod: 'browser_speech' });
      utterance.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') {
          finish({ deliveryMethod: 'browser_speech' });
        } else {
          finish({
            deliveryMethod: 'browser_speech',
            error: 'Browser voice playback unavailable. Check device speaker or language pack.',
          });
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      finish({
        deliveryMethod: 'browser_speech',
        error: 'Browser voice playback failed. Check speaker volume.',
      });
    }
  });
}
