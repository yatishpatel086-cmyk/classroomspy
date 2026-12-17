import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AlertSeverity,
  AlertType,
  AnnouncementLog,
  AuthorizedCamera,
  ClassroomAlert,
  ClassroomSettings,
  DailySummary,
  Language,
  UserProfile,
  VerificationStatus,
} from '../types/classroom';

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeText(value: string, maxLen: number, fallback = ''): string {
  const trimmed = (value || '').trim() || fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return ID_REGEX.test(cleaned) ? cleaned : 'id_' + Date.now();
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateKeyBounds(dateKey: string): { startMs: number; endMs: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  const end = new Date(y, (m || 1) - 1, (d || 1) + 1, 0, 0, 0, 0);
  return { startMs: start.getTime(), endMs: end.getTime() };
}

function isTimestampInDateKey(
  ts: { seconds?: number; toMillis?: () => number } | null | undefined,
  dateKey: string
): boolean {
  if (!ts) {
    // Pending optimistic serverTimestamp write belongs to the active day
    return dateKey === getTodayDateKey();
  }
  const ms = typeof ts.toMillis === 'function' ? ts.toMillis() : (ts.seconds ?? 0) * 1000;
  const { startMs, endMs } = getDateKeyBounds(dateKey);
  return ms >= startMs && ms < endMs;
}

const inFlightSummaryEnsure = new Map<string, Promise<void>>();

export async function ensureDailySummaryForDate(
  uid: string,
  dateKey = getTodayDateKey(),
  classroomLabel = 'Classroom 1'
): Promise<void> {
  const summaryId = sanitizeId(`${uid}_${dateKey}`);
  const existingPromise = inFlightSummaryEnsure.get(summaryId);
  if (existingPromise) {
    return existingPromise;
  }

  const summaryPath = `dailySummaries/${summaryId}`;
  const task = (async () => {
    try {
      const summaryRef = doc(db, 'dailySummaries', summaryId);
      const summarySnap = await getDoc(summaryRef);
      if (!summarySnap.exists()) {
        await setDoc(summaryRef, {
          teacherId: uid,
          dateKey,
          classroomLabel: sanitizeText(classroomLabel, 80, 'Classroom 1'),
          totalObservations: 0,
          seatedParticipatingCount: 0,
          handRaisedEvents: 0,
          standingMovingEvents: 0,
          groupActivityEvents: 0,
          attentionCheckEvents: 0,
          safetyCheckEvents: 0,
          verifiedAlertsCount: 0,
          dismissedAlertsCount: 0,
          announcementsDelivered: 0,
          peakApproximateParticipants: 0,
          monitoringMinutes: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, summaryPath);
    } finally {
      inFlightSummaryEnsure.delete(summaryId);
    }
  })();

  inFlightSummaryEnsure.set(summaryId, task);
  return task;
}

export async function ensureTeacherBootstrap(
  user: User,
  preferredLanguage: Language = 'gu'
): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const settingsPath = `classroomSettings/${uid}`;
  const dateKey = getTodayDateKey();

  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const profile: UserProfile = {
        uid,
        displayName: sanitizeText(user.displayName || 'Teacher', 100, 'Teacher'),
        role: 'teacher',
        preferredLanguage,
        schoolName: 'Bhikhapura Primary School',
        classroomName: 'Classroom 1',
      };
      await setDoc(userRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  try {
    const settingsRef = doc(db, 'classroomSettings', uid);
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      const defaultSettings: ClassroomSettings = {
        teacherId: uid,
        schoolAuthorized: false,
        parentConsentConfirmed: false,
        authorizationSignedBy: '',
        classroomLabel: 'Classroom 1',
        voiceAnnouncementsEnabled: false,
        requireTeacherApprovalForVoice: true,
        cloudVerificationEnabled: false,
        alertSensitivity: 'medium',
        alertNoisy: true,
        alertMovingAround: true,
        alertNeedsAttention: true,
        alertHandRaised: true,
        alertSafetyConcern: true,
        autoSnapshotOnMotion: false,
        autoDownloadSnapshot: false,
        autoVoiceOnMotionEnabled: false,
        notifyPhoneNumber: '',
        notifyChannel: 'whatsapp',
        autoSendPhoneAlert: false,
      };
      await setDoc(settingsRef, {
        ...defaultSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, settingsPath);
  }

  await ensureDailySummaryForDate(uid, dateKey, 'Classroom 1');
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function updateUserLanguage(uid: string, preferredLanguage: Language): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeClassroomSettings(
  uid: string,
  onData: (settings: ClassroomSettings | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `classroomSettings/${uid}`;
  return onSnapshot(
    doc(db, 'classroomSettings', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as ClassroomSettings) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function updateClassroomSettings(
  uid: string,
  updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `classroomSettings/${uid}`;
  const cleanPayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof updates.schoolAuthorized === 'boolean') cleanPayload.schoolAuthorized = updates.schoolAuthorized;
  if (typeof updates.parentConsentConfirmed === 'boolean')
    cleanPayload.parentConsentConfirmed = updates.parentConsentConfirmed;
  if (typeof updates.authorizationSignedBy === 'string')
    cleanPayload.authorizationSignedBy = sanitizeText(updates.authorizationSignedBy, 100);
  if (typeof updates.classroomLabel === 'string')
    cleanPayload.classroomLabel = sanitizeText(updates.classroomLabel, 80, 'Classroom 1');
  if (typeof updates.voiceAnnouncementsEnabled === 'boolean')
    cleanPayload.voiceAnnouncementsEnabled = updates.voiceAnnouncementsEnabled;
  if (typeof updates.requireTeacherApprovalForVoice === 'boolean')
    cleanPayload.requireTeacherApprovalForVoice = updates.requireTeacherApprovalForVoice;
  if (typeof updates.cloudVerificationEnabled === 'boolean')
    cleanPayload.cloudVerificationEnabled = updates.cloudVerificationEnabled;
  if (updates.alertSensitivity) cleanPayload.alertSensitivity = updates.alertSensitivity;
  if (typeof updates.alertNoisy === 'boolean') cleanPayload.alertNoisy = updates.alertNoisy;
  if (typeof updates.alertMovingAround === 'boolean') cleanPayload.alertMovingAround = updates.alertMovingAround;
  if (typeof updates.alertNeedsAttention === 'boolean') cleanPayload.alertNeedsAttention = updates.alertNeedsAttention;
  if (typeof updates.alertHandRaised === 'boolean') cleanPayload.alertHandRaised = updates.alertHandRaised;
  if (typeof updates.alertSafetyConcern === 'boolean') cleanPayload.alertSafetyConcern = updates.alertSafetyConcern;
  if (typeof updates.autoSnapshotOnMotion === 'boolean')
    cleanPayload.autoSnapshotOnMotion = updates.autoSnapshotOnMotion;
  if (typeof updates.autoDownloadSnapshot === 'boolean')
    cleanPayload.autoDownloadSnapshot = updates.autoDownloadSnapshot;
  if (typeof updates.autoVoiceOnMotionEnabled === 'boolean')
    cleanPayload.autoVoiceOnMotionEnabled = updates.autoVoiceOnMotionEnabled;
  if (typeof updates.notifyPhoneNumber === 'string')
    cleanPayload.notifyPhoneNumber = sanitizeText(updates.notifyPhoneNumber, 24);
  if (
    updates.notifyChannel === 'whatsapp' ||
    updates.notifyChannel === 'sms' ||
    updates.notifyChannel === 'both'
  )
    cleanPayload.notifyChannel = updates.notifyChannel;
  if (typeof updates.autoSendPhoneAlert === 'boolean')
    cleanPayload.autoSendPhoneAlert = updates.autoSendPhoneAlert;

  try {
    await updateDoc(doc(db, 'classroomSettings', uid), cleanPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeAuthorizedCameras(
  uid: string,
  onData: (cameras: AuthorizedCamera[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `classroomSettings/${uid}/cameras`;
  const q = query(
    collection(db, 'classroomSettings', uid, 'cameras'),
    where('teacherId', '==', uid),
    limit(10)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuthorizedCamera, 'id'>),
      }));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function saveAuthorizedCamera(
  uid: string,
  deviceId: string,
  label: string,
  zoneName: string
): Promise<void> {
  const camId = sanitizeId(`cam_${deviceId.slice(0, 24)}`);
  const path = `classroomSettings/${uid}/cameras/${camId}`;
  try {
    const camRef = doc(db, 'classroomSettings', uid, 'cameras', camId);
    const existing = await getDoc(camRef);
    if (existing.exists()) {
      await updateDoc(camRef, {
        label: sanitizeText(label, 120, 'Classroom Webcam'),
        zoneName: sanitizeText(zoneName, 60, 'Main Board'),
        authorized: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(camRef, {
        teacherId: uid,
        deviceId: sanitizeText(deviceId, 200, 'default'),
        label: sanitizeText(label, 120, 'Classroom Webcam'),
        zoneName: sanitizeText(zoneName, 60, 'Main Board'),
        authorized: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeAuthorizedCamera(uid: string, cameraId: string): Promise<void> {
  const path = `classroomSettings/${uid}/cameras/${cameraId}`;
  try {
    await deleteDoc(doc(db, 'classroomSettings', uid, 'cameras', cameraId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeClassroomAlerts(
  uid: string,
  onData: (alerts: ClassroomAlert[]) => void,
  onError: (err: Error) => void,
  dateKey = getTodayDateKey()
): Unsubscribe {
  const path = 'classroomAlerts';
  const q = query(
    collection(db, path),
    where('teacherId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClassroomAlert, 'id'>),
        }))
        .filter((item) => isTimestampInDateKey(item.createdAt, dateKey));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function createClassroomAlert(input: {
  teacherId: string;
  classroomLabel: string;
  cameraLabel: string;
  alertType: AlertType;
  severity: AlertSeverity;
  confidence: number;
  approximateParticipants: number;
  summary: string;
}): Promise<void> {
  const alertId = sanitizeId(`alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `classroomAlerts/${alertId}`;
  try {
    await setDoc(doc(db, 'classroomAlerts', alertId), {
      teacherId: input.teacherId,
      classroomLabel: sanitizeText(input.classroomLabel, 80, 'Classroom 1'),
      cameraLabel: sanitizeText(input.cameraLabel, 120, 'Classroom Camera'),
      alertType: input.alertType,
      severity: input.severity,
      confidence: Math.max(0, Math.min(1, Number(input.confidence.toFixed(2)))),
      approximateParticipants: Math.max(0, Math.min(120, Math.round(input.approximateParticipants))),
      summary: sanitizeText(input.summary, 300, 'Observation requiring teacher verification'),
      verificationStatus: 'pending_verification',
      teacherNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAlertVerification(
  uid: string,
  alertId: string,
  status: Extract<VerificationStatus, 'verified' | 'dismissed'>,
  teacherNote = ''
): Promise<void> {
  const path = `classroomAlerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'classroomAlerts', alertId), {
      verificationStatus: status,
      teacherNote: sanitizeText(teacherNote, 300),
      updatedAt: serverTimestamp(),
    });

    const dateKey = getTodayDateKey();
    await ensureDailySummaryForDate(uid, dateKey);
    const summaryId = sanitizeId(`${uid}_${dateKey}`);
    const summaryRef = doc(db, 'dailySummaries', summaryId);
    await updateDoc(summaryRef, {
      ...(status === 'verified'
        ? { verifiedAlertsCount: increment(1) }
        : { dismissedAlertsCount: increment(1) }),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeDailySummary(
  uid: string,
  onData: (summary: DailySummary | null) => void,
  onError: (err: Error) => void,
  dateKey = getTodayDateKey()
): Unsubscribe {
  const summaryId = sanitizeId(`${uid}_${dateKey}`);
  const path = `dailySummaries/${summaryId}`;
  return onSnapshot(
    doc(db, 'dailySummaries', summaryId),
    (snap) => {
      onData(snap.exists() ? ({ id: snap.id, ...snap.data() } as DailySummary) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function recordDailyObservationTick(
  uid: string,
  classroomLabel: string,
  deltas: {
    totalDelta: number;
    seatedDelta: number;
    handDelta: number;
    standingDelta: number;
    groupDelta: number;
    attentionDelta: number;
    safetyDelta: number;
    peakParticipants: number;
    minutesDelta: number;
  },
  dateKey = getTodayDateKey()
): Promise<void> {
  const summaryId = sanitizeId(`${uid}_${dateKey}`);
  const path = `dailySummaries/${summaryId}`;
  try {
    await ensureDailySummaryForDate(uid, dateKey, classroomLabel);
    await updateDoc(doc(db, 'dailySummaries', summaryId), {
      classroomLabel: sanitizeText(classroomLabel, 80, 'Classroom 1'),
      totalObservations: increment(Math.max(0, Math.round(deltas.totalDelta))),
      seatedParticipatingCount: increment(Math.max(0, Math.round(deltas.seatedDelta))),
      handRaisedEvents: increment(Math.max(0, Math.round(deltas.handDelta))),
      standingMovingEvents: increment(Math.max(0, Math.round(deltas.standingDelta))),
      groupActivityEvents: increment(Math.max(0, Math.round(deltas.groupDelta))),
      attentionCheckEvents: increment(Math.max(0, Math.round(deltas.attentionDelta))),
      safetyCheckEvents: increment(Math.max(0, Math.round(deltas.safetyDelta))),
      peakApproximateParticipants: Math.max(0, Math.min(120, Math.round(deltas.peakParticipants))),
      monitoringMinutes: increment(Math.max(0, Math.round(deltas.minutesDelta))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeAnnouncementLogs(
  uid: string,
  onData: (logs: AnnouncementLog[]) => void,
  onError: (err: Error) => void,
  dateKey = getTodayDateKey()
): Unsubscribe {
  const path = 'announcementLogs';
  const q = query(
    collection(db, path),
    where('teacherId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AnnouncementLog, 'id'>),
          }))
          .filter((item) => isTimestampInDateKey(item.createdAt, dateKey))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function logTeacherAnnouncement(input: {
  teacherId: string;
  classroomLabel: string;
  language: Language;
  messageText: string;
  deliveryMethod: 'gemini_tts' | 'browser_speech';
}): Promise<void> {
  const logId = sanitizeId(`ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `announcementLogs/${logId}`;
  try {
    await setDoc(doc(db, 'announcementLogs', logId), {
      teacherId: input.teacherId,
      classroomLabel: sanitizeText(input.classroomLabel, 80, 'Classroom 1'),
      language: input.language,
      messageText: sanitizeText(input.messageText, 300, 'Announcement'),
      deliveryMethod: input.deliveryMethod,
      approvedByTeacher: true,
      createdAt: serverTimestamp(),
    });

    const dateKey = getTodayDateKey();
    await ensureDailySummaryForDate(input.teacherId, dateKey, input.classroomLabel);
    const summaryId = sanitizeId(`${input.teacherId}_${dateKey}`);
    await updateDoc(doc(db, 'dailySummaries', summaryId), {
      announcementsDelivered: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
