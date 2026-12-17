import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, audioAi };
}

const clients = createGeminiClients();

interface CachedTtsAudio {
  audioBase64: string;
  mimeType: string;
}

const ttsAudioCache = new Map<string, CachedTtsAudio>();
let ttsRateLimitedUntil = 0;

interface CachedMovementInstruction {
  instructionText: string;
  movementSummary: string;
  cachedAt: number;
}

const movementInstructionCache = new Map<string, CachedMovementInstruction>();
let movementInstructionRateLimitedUntil = 0;

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const status = (err as { status?: number; code?: number })?.status;
  return (
    status === 429 ||
    /\b429\b|resource_exhausted|rate limit|quota/i.test(msg)
  );
}

function parseRetryAfterMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const hmsMatch = msg.match(/(?:(\d+)h)?(?:(\d+)m)?(\d+)s/i);
  if (hmsMatch) {
    const h = Number(hmsMatch[1] || 0);
    const m = Number(hmsMatch[2] || 0);
    const s = Number(hmsMatch[3] || 0);
    const totalMs = ((h * 3600) + (m * 60) + s) * 1000;
    if (totalMs > 0) {
      return Math.min(totalMs, 24 * 60 * 60 * 1000);
    }
  }
  return 60 * 60 * 1000; // Default 1 hour cooldown on daily/rate-limit exhaustion
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const wasmDir = path.resolve(process.cwd(), 'node_modules/@mediapipe/tasks-vision/wasm');
  if (fs.existsSync(wasmDir)) {
    app.use('/mediapipe-wasm', express.static(wasmDir));
  }

  app.get('/api/health', (_req, res) => {
    const hasTwilioAuth = Boolean(
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    );
    res.json({
      ok: true,
      geminiConfigured: Boolean(clients),
      twilioSmsConfigured: hasTwilioAuth && Boolean(process.env.TWILIO_FROM_NUMBER),
      twilioWhatsappConfigured: hasTwilioAuth && Boolean(process.env.TWILIO_WHATSAPP_FROM),
    });
  });

  // Ephemeral 5-minute in-memory photo store ONLY used when Twilio fetches MediaUrl
  const snapshotMediaStore = new Map<
    string,
    { buffer: Buffer; mimeType: string; expiresAt: number }
  >();

  function pruneExpiredSnapshots() {
    const now = Date.now();
    for (const [key, item] of snapshotMediaStore.entries()) {
      if (item.expiresAt <= now) {
        snapshotMediaStore.delete(key);
      }
    }
    while (snapshotMediaStore.size > 20) {
      const oldest = snapshotMediaStore.keys().next().value;
      if (oldest) snapshotMediaStore.delete(oldest);
    }
  }

  app.get('/api/notify/snapshot/:token', (req, res) => {
    pruneExpiredSnapshots();
    const token = req.params.token;
    if (!/^[a-f0-9]{32}$/.test(token)) {
      return res.status(404).end();
    }
    const entry = snapshotMediaStore.get(token);
    if (!entry || entry.expiresAt <= Date.now()) {
      snapshotMediaStore.delete(token);
      return res.status(404).end();
    }
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.send(entry.buffer);
  });

  app.post('/api/notify/send', async (req, res) => {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const smsFrom = process.env.TWILIO_FROM_NUMBER;
      const waFrom = process.env.TWILIO_WHATSAPP_FROM;

      const { phoneNumber, channel, message, imageBase64, mimeType } = req.body as {
        phoneNumber?: string;
        channel?: 'whatsapp' | 'sms' | 'both';
        message?: string;
        imageBase64?: string;
        mimeType?: string;
      };

      if (!phoneNumber || typeof phoneNumber !== 'string') {
        return res.status(400).json({ error: 'Valid destination phone number is required.' });
      }
      const cleanPhone = phoneNumber.replace(/[^0-9+]/g, '');
      if (cleanPhone.length < 8 || cleanPhone.length > 20) {
        return res.status(400).json({ error: 'Phone number must include country/valid digits (e.g. +919876543210).' });
      }
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ error: 'Alert message is required.' });
      }

      const targets: Array<'whatsapp' | 'sms'> =
        channel === 'both'
          ? ['whatsapp', 'sms']
          : channel === 'sms'
            ? ['sms']
            : ['whatsapp'];

      const availableTargets = targets.filter((t) =>
        Boolean(sid && token && (t === 'whatsapp' ? waFrom : smsFrom))
      );

      if (availableTargets.length === 0) {
        return res.status(503).json({
          error:
            channel === 'both'
              ? 'Automatic WhatsApp/SMS gateway is not configured on the server. Use the WhatsApp, SMS, or Share Photo + Info buttons below.'
              : channel === 'whatsapp'
                ? 'Automatic WhatsApp gateway is not configured on the server. Use the WhatsApp or Share Photo + Info button below.'
                : 'Automatic SMS gateway is not configured on the server. Use the SMS or Share Photo + Info button below.',
          code: 'GATEWAY_UNCONFIGURED',
        });
      }

      // Optionally host ephemeral photo MediaUrl when APP_URL is configured
      let mediaUrl: string | null = null;
      const appUrl = process.env.APP_URL?.trim();
      if (
        imageBase64 &&
        typeof imageBase64 === 'string' &&
        imageBase64.length < 2_500_000 &&
        appUrl &&
        /^https?:\/\//i.test(appUrl) &&
        !appUrl.includes('MY_APP_URL')
      ) {
        pruneExpiredSnapshots();
        const mediaToken = crypto.randomBytes(16).toString('hex');
        const safeMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        snapshotMediaStore.set(mediaToken, {
          buffer: Buffer.from(imageBase64, 'base64'),
          mimeType: safeMime,
          expiresAt: Date.now() + 5 * 60 * 1000,
        });
        mediaUrl = `${appUrl.replace(/\/$/, '')}/api/notify/snapshot/${mediaToken}`;
      }

      const basicAuth = Buffer.from(`${sid}:${token}`).toString('base64');
      const sentChannels: Array<'whatsapp' | 'sms'> = [];
      const errors: string[] = [];
      let mediaAttached = false;

      const normalizedPhone = cleanPhone.startsWith('+') ? cleanPhone : `+91${cleanPhone}`;

      for (const target of availableTargets) {
        const useWa = target === 'whatsapp';
        const fromRaw = (useWa ? waFrom : smsFrom) || '';
        const toField = useWa
          ? normalizedPhone.startsWith('whatsapp:')
            ? normalizedPhone
            : `whatsapp:${normalizedPhone}`
          : normalizedPhone;
        const fromField =
          useWa && !fromRaw.startsWith('whatsapp:') ? `whatsapp:${fromRaw}` : fromRaw;

        const sendTwilio = async (attachMedia: boolean) => {
          const form = new URLSearchParams({
            To: toField,
            From: fromField,
            Body: message.trim().slice(0, 1200),
          });
          if (attachMedia && mediaUrl) {
            form.set('MediaUrl', mediaUrl);
          }
          return fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
            {
              method: 'POST',
              headers: {
                Authorization: `Basic ${basicAuth}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: form.toString(),
            }
          );
        };

        let twilioResp = await sendTwilio(Boolean(mediaUrl));
        let twilioJson = (await twilioResp.json()) as { sid?: string; message?: string };

        // If SMS carrier rejects MMS MediaUrl, fall back cleanly to SMS text delivery
        if (!twilioResp.ok && !useWa && mediaUrl) {
          twilioResp = await sendTwilio(false);
          twilioJson = (await twilioResp.json()) as { sid?: string; message?: string };
          if (twilioResp.ok) {
            sentChannels.push('sms');
            continue;
          }
        }

        if (twilioResp.ok) {
          sentChannels.push(target);
          if (mediaUrl) mediaAttached = true;
        } else {
          errors.push(`${target.toUpperCase()}: ${twilioJson.message || 'Rejected by provider'}`);
        }
      }

      if (sentChannels.length === 0) {
        return res.status(502).json({
          error: errors.join(' | ') || 'Messaging provider rejected the request.',
          code: 'TWILIO_ERROR',
        });
      }

      return res.json({
        sent: true,
        sentChannels,
        mediaAttached,
        partialErrors: errors.length > 0 ? errors : undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Notification dispatch failed.';
      return res.status(502).json({ error: msg, code: 'NOTIFY_FAILED' });
    }
  });

  function wrapPcmAsWavBase64(
    rawBase64: string,
    mimeType: string
  ): { audioBase64: string; mimeType: string } {
    const lower = mimeType.toLowerCase();
    if (
      lower.includes('wav') ||
      lower.includes('mpeg') ||
      lower.includes('mp3') ||
      lower.includes('ogg')
    ) {
      return { audioBase64: rawBase64, mimeType };
    }
    const pcmBuffer = Buffer.from(rawBase64, 'base64');
    if (pcmBuffer.length >= 4 && pcmBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
      return { audioBase64: rawBase64, mimeType: 'audio/wav' };
    }
    const rateMatch = mimeType.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcmBuffer.length, 40);
    return {
      audioBase64: Buffer.concat([header, pcmBuffer]).toString('base64'),
      mimeType: 'audio/wav',
    };
  }

  app.post('/api/voice/announce', async (req, res) => {
    try {
      const { text, language } = req.body as {
        text?: string;
        language?: 'gu' | 'hi' | 'en';
      };

      if (!text || typeof text !== 'string' || text.trim().length === 0 || text.length > 300) {
        return res.status(400).json({ error: 'Announcement text must be between 1 and 300 characters.' });
      }

      const cleanText = text.trim();
      const langCode = language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      const languageName = language === 'gu' ? 'Gujarati' : language === 'hi' ? 'Hindi' : 'English';
      const cacheKey = `2.5:${langCode}:${cleanText}`;

      const cached = ttsAudioCache.get(cacheKey);
      if (cached) {
        return res.json({
          audioBase64: cached.audioBase64,
          mimeType: cached.mimeType,
          model: 'gemini-2.5-flash-preview-tts',
          cached: true,
        });
      }

      if (!clients) {
        return res.json({
          fallback: 'browser_speech',
          code: 'GEMINI_UNCONFIGURED',
        });
      }

      if (Date.now() < ttsRateLimitedUntil) {
        return res.json({
          fallback: 'browser_speech',
          rateLimited: true,
          code: 'TTS_RATE_LIMITED',
          retryAfterMs: ttsRateLimitedUntil - Date.now(),
        });
      }

      const stylePrompt =
        language === 'gu'
          ? 'Speak like a warm, calm, respectful primary school teacher in Gujarati:'
          : language === 'hi'
            ? 'Speak like a warm, calm, respectful primary school teacher in Hindi:'
            : 'Speak like a warm, calm, respectful primary school teacher:';

      const response = await clients.audioAi.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${stylePrompt} (${languageName}) ${cleanText}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Kore',
              },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find(
        (p) => p.inlineData?.data && p.inlineData.mimeType?.startsWith('audio/')
      );

      if (!audioPart?.inlineData?.data) {
        return res.json({
          fallback: 'browser_speech',
          code: 'EMPTY_AUDIO',
        });
      }

      const playable = wrapPcmAsWavBase64(
        audioPart.inlineData.data,
        audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000'
      );

      if (ttsAudioCache.size >= 60) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, playable);

      return res.json({
        audioBase64: playable.audioBase64,
        mimeType: playable.mimeType,
        model: 'gemini-2.5-flash-preview-tts',
      });
    } catch (err) {
      if (isRateLimitError(err)) {
        const retryAfterMs = parseRetryAfterMs(err);
        ttsRateLimitedUntil = Date.now() + retryAfterMs;
        console.warn('Gemini 2.5 Flash TTS rate limit reached; switching seamlessly to browser speech fallback.');
        return res.json({
          fallback: 'browser_speech',
          rateLimited: true,
          code: 'TTS_RATE_LIMITED',
          retryAfterMs,
        });
      }
      const message = err instanceof Error ? err.message : 'Failed to generate announcement audio.';
      console.warn('Gemini 2.5 Flash TTS unavailable, falling back to browser speech:', message);
      return res.json({
        fallback: 'browser_speech',
        code: 'TTS_FAILED',
      });
    }
  });

  app.post('/api/voice/movement-instruction', async (req, res) => {
    try {
      const {
        language = 'gu',
        movementPattern = 'calm_learning',
        motionScore = 0,
        approximateParticipants = 0,
        standingOrMovingCount = 0,
        handsRaisedCount = 0,
        seatedParticipating = 0,
        appearingDistractedCount = 0,
        groupActivityDetected = false,
        crowdingOrUnusualMotion = false,
        possibleSafetyConcern = false,
        majorityRatio = 0,
        majorityStateLabel = 'majority_seated',
        consensusConfidence = 0,
      } = req.body as {
        language?: 'gu' | 'hi' | 'en';
        movementPattern?: string;
        motionScore?: number;
        approximateParticipants?: number;
        standingOrMovingCount?: number;
        handsRaisedCount?: number;
        seatedParticipating?: number;
        appearingDistractedCount?: number;
        groupActivityDetected?: boolean;
        crowdingOrUnusualMotion?: boolean;
        possibleSafetyConcern?: boolean;
        majorityRatio?: number;
        majorityStateLabel?: string;
        consensusConfidence?: number;
      };

      const total = Math.max(approximateParticipants, seatedParticipating + standingOrMovingCount);
      const seatedPct = total > 0 ? Math.round((seatedParticipating / total) * 100) : 0;
      const movingPct = total > 0 ? Math.round((standingOrMovingCount / total) * 100) : 0;
      const cacheKey = `${language}:${movementPattern}:${majorityStateLabel}:${seatedParticipating > standingOrMovingCount ? 's' : 'm'}`;
      const cached = movementInstructionCache.get(cacheKey);
      if (cached && Date.now() - cached.cachedAt < 20_000) {
        return res.json({
          instructionText: cached.instructionText,
          movementSummary: cached.movementSummary,
        });
      }

      if (!clients || Date.now() < movementInstructionRateLimitedUntil) {
        return res.json({ fallback: 'local_rule' });
      }

      const targetLanguage =
        language === 'gu' ? 'Gujarati' : language === 'hi' ? 'Hindi' : 'English';

      const systemInstruction = `You are a highly accurate, gentle primary school classroom voice assistant at Bhikhapura Primary School.
Based strictly on the anonymized MAJORITY ("bahumati") classroom movement telemetry below, generate ONE short, polite, 100% accurate spoken instruction (1-2 short sentences, under 150 characters) in ${targetLanguage}.
STRICT ACCURACY & MAJORITY RULES:
- Base your instruction on what the MAJORITY of detected children are actually doing (${majorityRatio}% in ${majorityStateLabel}, verified across ${consensusConfidence}% of recent frames).
- NEVER scold the whole class if the majority (${seatedPct}%) are calmly seated and only 1 child moved — instead praise the calm majority and gently invite anyone standing to sit down.
- If the majority (${movingPct}%) are standing/walking or moving rapidly, politely ask everyone to return to their seats calmly.
- If safety concern / rapid crowding is detected, prioritize calm safety first.
- Never accuse, scold harshly, or name any child.`;

      const interaction = await clients.ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        input: `Verified majority movement telemetry:
- dominantPattern: ${movementPattern} (${majorityStateLabel}, ${majorityRatio}% of students, ${consensusConfidence}% temporal frame consensus)
- totalDetectedStudents: ${total}
- seatedParticipating: ${seatedParticipating} (${seatedPct}%)
- standingOrMovingCount: ${standingOrMovingCount} (${movingPct}%)
- handsRaisedCount: ${handsRaisedCount}
- appearingDistractedCount: ${appearingDistractedCount}
- smoothedMotionScore: ${motionScore}%
- groupActivityDetected: ${Boolean(groupActivityDetected)}
- crowdingOrUnusualMotion: ${Boolean(crowdingOrUnusualMotion)}
- possibleSafetyConcern: ${Boolean(possibleSafetyConcern)}

Write the spoken instruction and a concise majority-status summary (mentioning the exact majority ratio) in ${targetLanguage}.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              instructionText: { type: 'string' },
              movementSummary: { type: 'string' },
            },
            required: ['instructionText', 'movementSummary'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.json({ fallback: 'local_rule' });
      }
      const parsed = JSON.parse(raw) as {
        instructionText: string;
        movementSummary: string;
      };
      movementInstructionCache.set(cacheKey, {
        instructionText: parsed.instructionText,
        movementSummary: parsed.movementSummary,
        cachedAt: Date.now(),
      });
      return res.json(parsed);
    } catch (err) {
      if (isRateLimitError(err)) {
        movementInstructionRateLimitedUntil = Date.now() + parseRetryAfterMs(err);
      }
      return res.json({ fallback: 'local_rule' });
    }
  });

  app.post('/api/vision/verify-frame', async (req, res) => {
    try {
      if (!clients) {
        return res.status(503).json({
          error: 'Cloud scene verification is unavailable because GEMINI_API_KEY is not configured.',
          code: 'GEMINI_UNCONFIGURED',
        });
      }

      const { imageBase64, mimeType, language, localSummary } = req.body as {
        imageBase64?: string;
        mimeType?: 'image/jpeg' | 'image/png';
        language?: 'gu' | 'hi' | 'en';
        localSummary?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string' || imageBase64.length > 3_500_000) {
        return res.status(400).json({ error: 'Valid still frame image data is required.' });
      }

      const safeMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
      const targetLanguage =
        language === 'gu' ? 'Gujarati' : language === 'hi' ? 'Hindi' : 'English';

      const systemInstruction = `You are a privacy-first classroom observation assistant for Bhikhapura Primary School.
Analyze ONLY general, non-identifying classroom activities in the still image to help the teacher.
STRICT PRIVACY & CHILD SAFETY RULES:
- NEVER identify, name, or profile any student.
- NEVER infer emotions, facial expressions, or assign blame/punishment.
- Do NOT assume looking away or talking means misbehavior. Frame uncertain observations neutrally as suggestions for the teacher to verify.
- Count approximate participants in frame only (integer, 0 if empty/unclear).
- Output concise observation text in ${targetLanguage}.`;

      const interaction = await clients.ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: imageBase64,
          },
          {
            type: 'text',
            text: `Local on-device vision summary: ${localSummary || 'None'}. Provide an objective, teacher-verifiable summary of observable classroom activity in ${targetLanguage}.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              approximateParticipants: { type: 'integer' },
              seatedParticipating: { type: 'boolean' },
              handsRaisedObserved: { type: 'integer' },
              standingOrMovingObserved: { type: 'integer' },
              groupActivityObserved: { type: 'boolean' },
              crowdingOrSafetyFlag: { type: 'boolean' },
              needsTeacherVerification: { type: 'boolean' },
              observationSummary: { type: 'string' },
              suggestedAction: { type: 'string' },
            },
            required: [
              'approximateParticipants',
              'seatedParticipating',
              'handsRaisedObserved',
              'standingOrMovingObserved',
              'groupActivityObserved',
              'crowdingOrSafetyFlag',
              'needsTeacherVerification',
              'observationSummary',
              'suggestedAction',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Vision verification returned empty output.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Vision verification failed.';
      console.error('Vision verify error:', message);
      return res.status(502).json({ error: message });
    }
  });

  // Google Chat API Proxy Routes (Client OAuth Bearer token passed per request)
  let firebaseProjectId = 'useful-fact-fwjkk';
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsedCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsedCfg.projectId) {
        firebaseProjectId = parsedCfg.projectId;
      }
    }
  } catch {
    // fallback to default project id
  }
  const CHAT_CONFIG_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseProjectId}`;

  function extractBearerToken(req: express.Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') return null;
    const match = authHeader.match(/^Bearer\s+([^\s\r\n]+)$/i);
    return match ? match[1] : null;
  }

  function isValidChatSegment(segment: string | undefined): segment is string {
    if (!segment || typeof segment !== 'string') return false;
    if (segment.includes('..')) return false;
    return /^[a-zA-Z0-9._-]{1,160}$/.test(segment);
  }

  async function callGoogleChatApi(
    url: string,
    token: string,
    init?: RequestInit
  ): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
    const upstream = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    const rawText = await upstream.text();
    let parsed: Record<string, unknown> = {};
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = { rawText };
      }
    }
    return { ok: upstream.ok, status: upstream.status, data: parsed };
  }

  function sendGoogleChatError(
    res: express.Response,
    status: number,
    data: Record<string, unknown>,
    fallbackMessage: string
  ) {
    const errObj = data.error as
      | { message?: string; status?: string; code?: number }
      | undefined;
    const apiMessage = errObj?.message || fallbackMessage;
    const isAppNotFound =
      status === 404 ||
      /Google Chat app not found|hangouts-chat|configure the app/i.test(apiMessage);
    const isWorkspaceRequired =
      status === 403 ||
      /workspace|consumer|not enabled|insufficient/i.test(apiMessage);

    return res.status(status).json({
      error: apiMessage,
      code:
        status === 401
          ? 'CHAT_UNAUTHENTICATED'
          : isAppNotFound
            ? 'CHAT_APP_NOT_CONFIGURED'
            : isWorkspaceRequired
              ? 'CHAT_WORKSPACE_OR_PERMISSION_ERROR'
              : 'CHAT_API_ERROR',
      consoleUrl: CHAT_CONFIG_URL,
      status,
    });
  }

  app.get('/api/chat/spaces', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    try {
      const result = await callGoogleChatApi(
        'https://chat.googleapis.com/v1/spaces?pageSize=50',
        token
      );
      if (!result.ok) {
        return sendGoogleChatError(res, result.status, result.data, 'Unable to load Google Chat spaces.');
      }
      return res.json({
        spaces: Array.isArray(result.data.spaces) ? result.data.spaces : [],
        consoleUrl: CHAT_CONFIG_URL,
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to connect to Google Chat API.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  app.post('/api/chat/spaces', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    const { displayName } = req.body as { displayName?: string };
    const cleanName = typeof displayName === 'string' ? displayName.trim() : '';
    if (cleanName.length < 2 || cleanName.length > 128) {
      return res.status(400).json({ error: 'Space name must be between 2 and 128 characters.' });
    }
    try {
      const result = await callGoogleChatApi('https://chat.googleapis.com/v1/spaces', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spaceType: 'SPACE',
          displayName: cleanName,
        }),
      });
      if (!result.ok) {
        return sendGoogleChatError(res, result.status, result.data, 'Unable to create Google Chat space.');
      }
      return res.json({ space: result.data });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to create Google Chat space.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  app.get('/api/chat/spaces/:spaceId/messages', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    const { spaceId } = req.params;
    if (!isValidChatSegment(spaceId)) {
      return res.status(400).json({ error: 'Invalid Google Chat space ID.' });
    }
    try {
      const [messagesRes, membersRes] = await Promise.all([
        callGoogleChatApi(
          `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/messages?pageSize=30&orderBy=createTime%20desc`,
          token
        ),
        callGoogleChatApi(
          `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/members?pageSize=50`,
          token
        ),
      ]);
      if (!messagesRes.ok) {
        return sendGoogleChatError(res, messagesRes.status, messagesRes.data, 'Unable to load space messages.');
      }
      return res.json({
        messages: Array.isArray(messagesRes.data.messages) ? messagesRes.data.messages : [],
        memberships: membersRes.ok && Array.isArray(membersRes.data.memberships)
          ? membersRes.data.memberships
          : [],
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to load messages from Google Chat.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  app.post('/api/chat/spaces/:spaceId/messages', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    const { spaceId } = req.params;
    if (!isValidChatSegment(spaceId)) {
      return res.status(400).json({ error: 'Invalid Google Chat space ID.' });
    }

    const { text, imageBase64, mimeType, fileName } = req.body as {
      text?: string;
      imageBase64?: string;
      mimeType?: string;
      fileName?: string;
    };

    const cleanText = typeof text === 'string' ? text.trim() : '';
    const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
    if (!cleanText && !hasImage) {
      return res.status(400).json({ error: 'Message text or image attachment is required.' });
    }
    if (cleanText.length > 4096) {
      return res.status(400).json({ error: 'Message text cannot exceed 4096 characters.' });
    }

    try {
      let attachmentPayload: Array<Record<string, unknown>> | undefined;
      let attachmentAttached = false;
      let attachmentWarning: string | undefined;

      if (hasImage && imageBase64.length < 3_000_000) {
        const safeMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        const safeFileName = (fileName || 'classroom_snapshot.jpg')
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .slice(0, 80);
        const boundary = `chat_boundary_${crypto.randomBytes(12).toString('hex')}`;
        const metaPart = Buffer.from(
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({
            filename: safeFileName,
          })}\r\n`
        );
        const fileHeader = Buffer.from(
          `--${boundary}\r\nContent-Type: ${safeMime}\r\n\r\n`
        );
        const fileBytes = Buffer.from(imageBase64, 'base64');
        const closing = Buffer.from(`\r\n--${boundary}--\r\n`);
        const multipartBody = Buffer.concat([metaPart, fileHeader, fileBytes, closing]);

        const uploadResp = await fetch(
          `https://chat.googleapis.com/upload/v1/spaces/${encodeURIComponent(spaceId)}/attachments?uploadType=multipart`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
            },
            body: multipartBody,
          }
        );

        const uploadText = await uploadResp.text();
        let uploadJson: Record<string, unknown> = {};
        try {
          uploadJson = uploadText ? (JSON.parse(uploadText) as Record<string, unknown>) : {};
        } catch {
          uploadJson = {};
        }

        if (uploadResp.ok && uploadJson.attachmentDataRef) {
          attachmentPayload = [
            {
              contentName: safeFileName,
              contentType: safeMime,
              attachmentDataRef: uploadJson.attachmentDataRef,
              source: 'UPLOADED_CONTENT',
            },
          ];
          attachmentAttached = true;
        } else {
          const uploadErr = (uploadJson.error as { message?: string } | undefined)?.message;
          attachmentWarning =
            uploadErr || 'Photo attachment could not be uploaded; sent text report instead.';
        }
      }

      const bodyPayload: Record<string, unknown> = {
        text: cleanText || 'Classroom motion snapshot attached.',
      };
      if (attachmentPayload) {
        bodyPayload.attachment = attachmentPayload;
      }

      const msgRes = await callGoogleChatApi(
        `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/messages`,
        token,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        }
      );

      if (!msgRes.ok) {
        return sendGoogleChatError(res, msgRes.status, msgRes.data, 'Unable to send Google Chat message.');
      }

      return res.json({
        message: msgRes.data,
        attachmentAttached,
        attachmentWarning,
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to post Google Chat message.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  app.delete('/api/chat/spaces/:spaceId/messages/:messageId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    const { spaceId, messageId } = req.params;
    if (!isValidChatSegment(spaceId) || !isValidChatSegment(messageId)) {
      return res.status(400).json({ error: 'Invalid Google Chat space or message ID.' });
    }
    try {
      const delRes = await callGoogleChatApi(
        `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/messages/${encodeURIComponent(messageId)}`,
        token,
        { method: 'DELETE' }
      );
      if (!delRes.ok) {
        return sendGoogleChatError(res, delRes.status, delRes.data, 'Unable to delete Google Chat message.');
      }
      return res.json({ deleted: true });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to delete Google Chat message.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  app.post('/api/chat/spaces/:spaceId/messages/:messageId/reactions', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Google Chat authorization token is required.', code: 'CHAT_UNAUTHENTICATED' });
    }
    const { spaceId, messageId } = req.params;
    const { unicode } = req.body as { unicode?: string };
    if (!isValidChatSegment(spaceId) || !isValidChatSegment(messageId)) {
      return res.status(400).json({ error: 'Invalid Google Chat space or message ID.' });
    }
    const cleanEmoji = typeof unicode === 'string' ? unicode.trim() : '';
    if (!cleanEmoji || cleanEmoji.length > 16) {
      return res.status(400).json({ error: 'Valid emoji reaction is required.' });
    }
    try {
      const reactRes = await callGoogleChatApi(
        `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/messages/${encodeURIComponent(messageId)}/reactions`,
        token,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji: { unicode: cleanEmoji } }),
        }
      );
      if (!reactRes.ok) {
        return sendGoogleChatError(res, reactRes.status, reactRes.data, 'Unable to add reaction.');
      }
      return res.json({ reaction: reactRes.data });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to add reaction.',
        consoleUrl: CHAT_CONFIG_URL,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bhikhapura Smart Classroom AI running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
