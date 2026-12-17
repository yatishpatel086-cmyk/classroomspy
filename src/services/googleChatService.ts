import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DailySummary,
  GoogleChatMember,
  GoogleChatMessage,
  GoogleChatSpace,
  Language,
  LiveObservationMetrics,
  MotionSnapshot,
  RecordedActivityStats,
} from '../types/classroom';

export const GOOGLE_CHAT_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

export class GoogleChatApiError extends Error {
  status: number;
  code: string;
  consoleUrl: string;

  constructor(message: string, status: number, code: string, consoleUrl?: string) {
    super(message);
    this.name = 'GoogleChatApiError';
    this.status = status;
    this.code = code;
    this.consoleUrl = consoleUrl || GOOGLE_CHAT_CONSOLE_URL;
  }
}

export function extractSpaceId(spaceName: string): string {
  return spaceName.startsWith('spaces/') ? spaceName.slice('spaces/'.length) : spaceName;
}

export function extractMessageId(messageName: string): string {
  const parts = messageName.split('/');
  return parts[parts.length - 1] || messageName;
}

async function parseChatResponse<T>(resp: Response): Promise<T> {
  const data = (await resp.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    consoleUrl?: string;
  };
  if (!resp.ok) {
    throw new GoogleChatApiError(
      data.error || `Google Chat request failed (${resp.status})`,
      resp.status,
      data.code || 'CHAT_API_ERROR',
      data.consoleUrl || GOOGLE_CHAT_CONSOLE_URL
    );
  }
  return data as T;
}

export async function listGoogleChatSpaces(accessToken: string): Promise<GoogleChatSpace[]> {
  const resp = await fetch('/api/chat/spaces', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const data = await parseChatResponse<{ spaces: GoogleChatSpace[] }>(resp);
  return data.spaces || [];
}

export async function createGoogleChatSpace(
  accessToken: string,
  displayName: string
): Promise<GoogleChatSpace> {
  const resp = await fetch('/api/chat/spaces', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ displayName }),
  });
  const data = await parseChatResponse<{ space: GoogleChatSpace }>(resp);
  return data.space;
}

export async function listGoogleChatMessages(
  accessToken: string,
  spaceName: string
): Promise<{ messages: GoogleChatMessage[]; memberships: GoogleChatMember[] }> {
  const spaceId = extractSpaceId(spaceName);
  const resp = await fetch(`/api/chat/spaces/${encodeURIComponent(spaceId)}/messages`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return parseChatResponse<{ messages: GoogleChatMessage[]; memberships: GoogleChatMember[] }>(resp);
}

export async function sendGoogleChatMessage(
  accessToken: string,
  spaceName: string,
  payload: {
    text: string;
    snapshot?: MotionSnapshot | null;
  }
): Promise<{
  message: GoogleChatMessage;
  attachmentAttached?: boolean;
  attachmentWarning?: string;
}> {
  const spaceId = extractSpaceId(spaceName);
  const imageBase64 =
    payload.snapshot?.dataUrl && payload.snapshot.dataUrl.includes(',')
      ? payload.snapshot.dataUrl.split(',')[1]
      : undefined;

  const resp = await fetch(`/api/chat/spaces/${encodeURIComponent(spaceId)}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: payload.text,
      imageBase64,
      mimeType: 'image/jpeg',
      fileName: payload.snapshot?.fileName,
    }),
  });
  return parseChatResponse<{
    message: GoogleChatMessage;
    attachmentAttached?: boolean;
    attachmentWarning?: string;
  }>(resp);
}

export async function deleteGoogleChatMessage(
  accessToken: string,
  spaceName: string,
  messageName: string
): Promise<void> {
  const spaceId = extractSpaceId(spaceName);
  const messageId = extractMessageId(messageName);
  const resp = await fetch(
    `/api/chat/spaces/${encodeURIComponent(spaceId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  await parseChatResponse<{ deleted: boolean }>(resp);
}

export async function reactToGoogleChatMessage(
  accessToken: string,
  spaceName: string,
  messageName: string,
  unicode: string
): Promise<void> {
  const spaceId = extractSpaceId(spaceName);
  const messageId = extractMessageId(messageName);
  const resp = await fetch(
    `/api/chat/spaces/${encodeURIComponent(spaceId)}/messages/${encodeURIComponent(messageId)}/reactions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ unicode }),
    }
  );
  await parseChatResponse<{ reaction: unknown }>(resp);
}

export function formatDailySummaryForChat(
  language: Language,
  classroomLabel: string,
  dateKey: string,
  summary: DailySummary | null,
  recordedStats: RecordedActivityStats,
  liveMetrics: LiveObservationMetrics | null
): string {
  const obs = summary?.totalObservations ?? 0;
  const peak = Math.max(
    summary?.peakApproximateParticipants ?? 0,
    recordedStats.peakParticipants,
    liveMetrics?.approximateParticipants ?? 0
  );
  const seated = Math.max(summary?.seatedParticipatingCount ?? 0, recordedStats.seatedEvents);
  const hands = Math.max(summary?.handRaisedEvents ?? 0, recordedStats.handRaisedEvents);
  const moving = Math.max(
    summary?.standingMovingEvents ?? 0,
    recordedStats.standingMovingEvents
  );
  const verified = summary?.verifiedAlertsCount ?? 0;
  const announcements = summary?.announcementsDelivered ?? 0;

  if (language === 'gu') {
    return [
      `🏫 ભીખાપુરા પ્રાથમિક શાળા — દૈનિક વર્ગખંડ અહેવાલ (${dateKey})`,
      `📍 વર્ગખંડ: ${classroomLabel}`,
      `👥 મહત્તમ હાજરી (અંદાજિત): ${peak}`,
      `🪑 બેસીને ભાગ લેતા: ${seated} · ✋ હાથ ઊંચા: ${hands} · 🚶 હલનચલન: ${moving}`,
      `📊 કુલ અવલોકનો: ${obs} · ✅ ચકાસેલ ચેતવણીઓ: ${verified} · 🔊 જાહેરાતો: ${announcements}`,
      liveMetrics
        ? `🎥 લાઇવ સ્થિતિ: ${liveMetrics.majorityRatio}% (${liveMetrics.majorityStateLabel})`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (language === 'hi') {
    return [
      `🏫 भीखापुरा प्राथमिक विद्यालय — दैनिक कक्षा रिपोर्ट (${dateKey})`,
      `📍 कक्षा: ${classroomLabel}`,
      `👥 अधिकतम अनुमानित उपस्थिति: ${peak}`,
      `🪑 बैठकर भागीदारी: ${seated} · ✋ हाथ ऊपर: ${hands} · 🚶 हलचल: ${moving}`,
      `📊 कुल अवलोकन: ${obs} · ✅ सत्यापित अलर्ट: ${verified} · 🔊 घोषणाएं: ${announcements}`,
      liveMetrics
        ? `🎥 लाइव स्थिति: ${liveMetrics.majorityRatio}% (${liveMetrics.majorityStateLabel})`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `🏫 Bhikhapura Primary School — Daily Classroom Report (${dateKey})`,
    `📍 Classroom: ${classroomLabel}`,
    `👥 Peak Approx. Participants: ${peak}`,
    `🪑 Seated & Active: ${seated} · ✋ Hands Raised: ${hands} · 🚶 Moving: ${moving}`,
    `📊 Total Observations: ${obs} · ✅ Verified Alerts: ${verified} · 🔊 Announcements: ${announcements}`,
    liveMetrics
      ? `🎥 Live Status: ${liveMetrics.majorityRatio}% (${liveMetrics.majorityStateLabel})`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}
