import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertTriangle, Bell, Check, LogOut, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { CameraMonitorPanel } from './components/CameraMonitorPanel';
import { ChatConfirmModal } from './components/ChatConfirmModal';
import { DailySummaryPanel } from './components/DailySummaryPanel';
import { GoogleChatPanel } from './components/GoogleChatPanel';
import { MotionSnapshotsPanel } from './components/MotionSnapshotsPanel';
import { PrivacyConsentPanel } from './components/PrivacyConsentPanel';
import { SchoolCrest } from './components/SchoolCrest';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { VoiceAssistantPanel } from './components/VoiceAssistantPanel';
import { ANNOUNCEMENT_PRESETS, TRANSLATIONS } from './i18n/translations';
import {
  auth,
  clearGoogleChatAccessToken,
  connectGoogleChatWithGoogle,
  getGoogleChatAccessToken,
  getGoogleChatAccountEmail,
  signInTeacherWithGoogle,
  signOutTeacher,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createClassroomAlert,
  ensureDailySummaryForDate,
  ensureTeacherBootstrap,
  getTodayDateKey,
  logTeacherAnnouncement,
  recordDailyObservationTick,
  removeAuthorizedCamera,
  saveAuthorizedCamera,
  subscribeAnnouncementLogs,
  subscribeAuthorizedCameras,
  subscribeClassroomAlerts,
  subscribeClassroomSettings,
  subscribeDailySummary,
  subscribeUserProfile,
  updateAlertVerification,
  updateClassroomSettings,
  updateUserLanguage,
} from './services/classroomFirestore';
import {
  createGoogleChatSpace,
  deleteGoogleChatMessage,
  GoogleChatApiError,
  listGoogleChatMessages,
  listGoogleChatSpaces,
  reactToGoogleChatMessage,
  sendGoogleChatMessage,
} from './services/googleChatService';
import { generateMovementInstruction } from './services/movementGuidance';
import { ClassroomVisionEngine } from './services/visionEngine';
import { speakWithGeminiOrBrowser, stopActiveAnnouncementAudio } from './services/voiceService';
import type {
  AiMovementInstruction,
  AlertSeverity,
  AlertType,
  AnnouncementLog,
  AuthorizedCamera,
  CameraConnectionStatus,
  ClassroomAlert,
  ClassroomSettings,
  CloudVerificationResult,
  DailySummary,
  GoogleChatMember,
  GoogleChatMessage,
  GoogleChatPendingAction,
  GoogleChatSpace,
  Language,
  LiveObservationMetrics,
  MotionSnapshot,
  MovementPattern,
  RecordedActivityStats,
  UserProfile,
  VisionEngineStatus,
} from './types/classroom';

type ActiveTab = 'monitor' | 'alerts' | 'voice' | 'summary' | 'chat' | 'privacy';

const EMPTY_RECORDED_STATS: RecordedActivityStats = {
  motionEvents: 0,
  peakMotionScore: 0,
  peakParticipants: 0,
  seatedEvents: 0,
  handRaisedEvents: 0,
  standingMovingEvents: 0,
  distractedEvents: 0,
  groupActivityEvents: 0,
  crowdingEvents: 0,
  safetyEvents: 0,
  lastMotionAt: null,
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [language, setLanguage] = useState<Language>('gu');
  const [activeTab, setActiveTab] = useState<ActiveTab>('monitor');

  const [, setUserProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<ClassroomSettings | null>(null);
  const [authorizedCameras, setAuthorizedCameras] = useState<AuthorizedCamera[]>([]);
  const [alerts, setAlerts] = useState<ClassroomAlert[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [announcementLogs, setAnnouncementLogs] = useState<AnnouncementLog[]>([]);
  const [activeDateKey, setActiveDateKey] = useState<string>(() => getTodayDateKey());
  const [firestoreError, setFirestoreError] = useState('');

  // Live Camera & Vision State (NEVER fake data)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const visionEngineRef = useRef<ClassroomVisionEngine | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraConnectionStatus>('disconnected');
  const [cameraError, setCameraError] = useState('');
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [visionStatus, setVisionStatus] = useState<VisionEngineStatus>('idle');
  const [visionError, setVisionError] = useState('');
  const [liveMetrics, setLiveMetrics] = useState<LiveObservationMetrics | null>(null);
  const [recordedStats, setRecordedStats] =
    useState<RecordedActivityStats>(EMPTY_RECORDED_STATS);

  // Cloud Scene Verification (Opt-In)
  const [cloudVerifying, setCloudVerifying] = useState(false);
  const [cloudVerificationResult, setCloudVerificationResult] =
    useState<CloudVerificationResult | null>(null);
  const [cloudError, setCloudError] = useState('');

  // Voice Assistant & AI Movement Guidance State
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const [preferBrowserSpeech, setPreferBrowserSpeech] = useState(false);
  const [lastAiInstruction, setLastAiInstruction] = useState<AiMovementInstruction | null>(null);
  const [generatingInstruction, setGeneratingInstruction] = useState(false);

  // Motion Snapshots State (Download Only)
  const [snapshots, setSnapshots] = useState<MotionSnapshot[]>([]);

  // Google Chat Workspace State (OAuth token strictly kept in memory)
  const [chatToken, setChatToken] = useState<string | null>(() => getGoogleChatAccessToken());
  const [chatAccountEmail, setChatAccountEmail] = useState<string | null>(() =>
    getGoogleChatAccountEmail()
  );
  const [connectingChat, setConnectingChat] = useState(false);
  const [chatSpaces, setChatSpaces] = useState<GoogleChatSpace[]>([]);
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [selectedSpaceName, setSelectedSpaceName] = useState('');
  const [chatMessages, setChatMessages] = useState<GoogleChatMessage[]>([]);
  const [chatMemberships, setChatMemberships] = useState<GoogleChatMember[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState<{
    message: string;
    code?: string;
    consoleUrl?: string;
  } | null>(null);
  const [chatNotice, setChatNotice] = useState('');
  const [pendingChatAction, setPendingChatAction] = useState<GoogleChatPendingAction | null>(null);
  const [executingChatAction, setExecutingChatAction] = useState(false);

  // Cooldown refs to prevent excessive Firestore writes while never losing recorded events
  const lastAlertSentRef = useRef<Record<string, number>>({});
  const lastRecordedEventRef = useRef<Record<string, number>>({});
  const lastSnapshotAtRef = useRef<number>(0);
  const lastAutoVoiceAtRef = useRef<number>(0);
  const lastMovementPatternRef = useRef<MovementPattern>('calm_learning');
  const generatingInstructionRef = useRef<boolean>(false);
  const lastSummaryFlushRef = useRef<number>(0);
  const lastMinuteTickRef = useRef<number>(0);
  const pendingDeltaRef = useRef({
    totalDelta: 0,
    seatedDelta: 0,
    handDelta: 0,
    standingDelta: 0,
    groupDelta: 0,
    attentionDelta: 0,
    safetyDelta: 0,
    peakParticipants: 0,
    minutesDelta: 0,
  });

  const t = TRANSLATIONS[language];

  // 1. Startup Firestore connection test + Auth state listener
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        clearGoogleChatAccessToken();
        setChatToken(null);
        setChatAccountEmail(null);
        setChatSpaces([]);
        setSelectedSpaceName('');
        setChatMessages([]);
        setChatMemberships([]);
        setChatError(null);
        setChatNotice('');
      }
    });
    return unsub;
  }, []);

  // 1b. Automatic 12:00 AM midnight rollover detector (handles overnight tab open + wake from sleep)
  useEffect(() => {
    const checkDateRollover = () => {
      const currentKey = getTodayDateKey();
      setActiveDateKey((prev) => (prev === currentKey ? prev : currentKey));
    };

    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1,
      0
    );
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
    const midnightTimer = window.setTimeout(checkDateRollover, msUntilMidnight);
    const pollInterval = window.setInterval(checkDateRollover, 15_000);
    const onFocusOrVisible = () => {
      if (document.visibilityState !== 'hidden') {
        checkDateRollover();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [activeDateKey]);

  // 2a. Bootstrap & attach persistent profile/settings/camera listeners once authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setUserProfile(null);
      setSettings(null);
      setAuthorizedCameras([]);
      return;
    }

    let cancelled = false;
    const unsubscribers: Array<() => void> = [];

    const onError = (err: Error) => {
      if (!cancelled) {
        setFirestoreError(err.message);
      }
    };

    ensureTeacherBootstrap(user, language)
      .then(() => {
        if (cancelled) return;
        unsubscribers.push(
          subscribeUserProfile(
            user.uid,
            (profile) => {
              setUserProfile(profile);
              if (profile?.preferredLanguage) {
                setLanguage(profile.preferredLanguage);
              }
            },
            onError
          ),
          subscribeClassroomSettings(user.uid, setSettings, onError),
          subscribeAuthorizedCameras(user.uid, setAuthorizedCameras, onError)
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setFirestoreError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      unsubscribers.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // 2b. Daily classroom data (resets automatically to 0 after 12:00 AM midnight)
  useEffect(() => {
    setAlerts([]);
    setDailySummary(null);
    setRecordedStats(EMPTY_RECORDED_STATS);
    setAnnouncementLogs([]);
    setSnapshots([]);
    setLastAiInstruction(null);
    setCloudVerificationResult(null);
    lastAlertSentRef.current = {};
    lastRecordedEventRef.current = {};
    lastSnapshotAtRef.current = 0;
    lastAutoVoiceAtRef.current = 0;
    lastSummaryFlushRef.current = 0;
    lastMinuteTickRef.current = 0;
    pendingDeltaRef.current = {
      totalDelta: 0,
      seatedDelta: 0,
      handDelta: 0,
      standingDelta: 0,
      groupDelta: 0,
      attentionDelta: 0,
      safetyDelta: 0,
      peakParticipants: 0,
      minutesDelta: 0,
    };

    if (!authReady || !user) {
      return;
    }

    let cancelled = false;
    const unsubscribers: Array<() => void> = [];

    const onError = (err: Error) => {
      if (!cancelled) {
        setFirestoreError(err.message);
      }
    };

    ensureDailySummaryForDate(user.uid, activeDateKey, 'Classroom 1')
      .then(() => {
        if (cancelled) return;
        unsubscribers.push(
          subscribeClassroomAlerts(user.uid, setAlerts, onError, activeDateKey),
          subscribeDailySummary(
            user.uid,
            (summary) => {
              setDailySummary(summary);
              if (summary) {
                setRecordedStats((prev) => ({
                  ...prev,
                  peakParticipants: Math.max(
                    prev.peakParticipants,
                    summary.peakApproximateParticipants || 0
                  ),
                  seatedEvents: Math.max(
                    prev.seatedEvents,
                    summary.seatedParticipatingCount || 0
                  ),
                  handRaisedEvents: Math.max(
                    prev.handRaisedEvents,
                    summary.handRaisedEvents || 0
                  ),
                  standingMovingEvents: Math.max(
                    prev.standingMovingEvents,
                    summary.standingMovingEvents || 0
                  ),
                  groupActivityEvents: Math.max(
                    prev.groupActivityEvents,
                    summary.groupActivityEvents || 0
                  ),
                  crowdingEvents: Math.max(
                    prev.crowdingEvents,
                    summary.attentionCheckEvents || 0
                  ),
                  safetyEvents: Math.max(
                    prev.safetyEvents,
                    summary.safetyCheckEvents || 0
                  ),
                  motionEvents: Math.max(
                    prev.motionEvents,
                    summary.standingMovingEvents || 0,
                    summary.totalObservations || 0
                  ),
                }));
              }
            },
            onError,
            activeDateKey
          ),
          subscribeAnnouncementLogs(user.uid, setAnnouncementLogs, onError, activeDateKey)
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setFirestoreError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      unsubscribers.forEach((fn) => fn());
    };
  }, [authReady, user?.uid, activeDateKey]);

  // Enumerate connected video devices
  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setAvailableDevices(videoInputs);
      if (videoInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch {
      // ignore enumeration issues before permission
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    void refreshDevices();
  }, [refreshDevices]);

  const flushPendingSummary = useCallback(() => {
    if (!user) return;
    const d = pendingDeltaRef.current;
    if (
      d.totalDelta === 0 &&
      d.seatedDelta === 0 &&
      d.handDelta === 0 &&
      d.standingDelta === 0 &&
      d.groupDelta === 0 &&
      d.attentionDelta === 0 &&
      d.safetyDelta === 0 &&
      d.minutesDelta === 0
    ) {
      return;
    }
    const payload = { ...d };
    pendingDeltaRef.current = {
      totalDelta: 0,
      seatedDelta: 0,
      handDelta: 0,
      standingDelta: 0,
      groupDelta: 0,
      attentionDelta: 0,
      safetyDelta: 0,
      peakParticipants: payload.peakParticipants,
      minutesDelta: 0,
    };
    const classroomLabel = settings?.classroomLabel || 'Classroom 1';
    void recordDailyObservationTick(user.uid, classroomLabel, payload, activeDateKey).catch(
      () => undefined
    );
  }, [user, settings?.classroomLabel, activeDateKey]);

  const disconnectCamera = useCallback(() => {
    flushPendingSummary();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
    }
    setCameraStatus('disconnected');
    setCameraError('');
    setLiveMetrics(null);
  }, [flushPendingSummary]);

  const connectCamera = useCallback(
    async (requestedDeviceId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('error');
        setCameraError('Browser camera API (getUserMedia) is unavailable in this environment.');
        return;
      }

      // Clean up existing stream first
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }

      setCameraStatus('requesting_permission');
      setCameraError('');

      try {
        const videoConstraints: MediaTrackConstraints = requestedDeviceId
          ? {
              deviceId: { exact: requestedDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: 'environment',
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false, // STRICT PRIVACY: No audio / microphone recording
        });

        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        const activeTrack = stream.getVideoTracks()[0];
        const trackDeviceId = activeTrack?.getSettings().deviceId || requestedDeviceId || '';
        if (trackDeviceId) {
          setSelectedDeviceId(trackDeviceId);
        }

        setCameraStatus('connected');
        await refreshDevices();

        // Initialize real local MediaPipe computer vision engine
        if (!visionEngineRef.current) {
          visionEngineRef.current = new ClassroomVisionEngine();
        }
        await visionEngineRef.current.initialize({
          onStatusChange: (status, errMsg) => {
            setVisionStatus(status);
            setVisionError(errMsg || '');
          },
        });
      } catch (err) {
        const domErr = err as DOMException;
        if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
          setCameraStatus('permission_denied');
        } else if (
          domErr?.name === 'NotFoundError' ||
          domErr?.name === 'DevicesNotFoundError' ||
          domErr?.name === 'OverconstrainedError'
        ) {
          setCameraStatus('no_device_found');
        } else {
          setCameraStatus('error');
          setCameraError(domErr?.message || 'Unable to open camera.');
        }
      }
    },
    [refreshDevices]
  );

  // Clean up camera & vision engine on unmount
  useEffect(() => {
    return () => {
      disconnectCamera();
      visionEngineRef.current?.dispose();
      stopActiveAnnouncementAudio();
    };
  }, [disconnectCamera]);

  const handleApproveAndSpeak = useCallback(
    async (text: string, targetLang: Language) => {
      if (!user || !settings?.voiceAnnouncementsEnabled) return;
      setVoiceError('');
      setSpeakingText(text);
      try {
        const result = await speakWithGeminiOrBrowser(text, targetLang, preferBrowserSpeech);
        if (result.error) {
          setVoiceError(result.error);
        }
        await logTeacherAnnouncement({
          teacherId: user.uid,
          classroomLabel: settings.classroomLabel || 'Classroom 1',
          language: targetLang,
          messageText: text,
          deliveryMethod: result.deliveryMethod,
        });
      } catch (err) {
        setVoiceError(err instanceof Error ? err.message : 'Announcement playback failed.');
      } finally {
        setSpeakingText(null);
      }
    },
    [user, settings?.voiceAnnouncementsEnabled, settings?.classroomLabel, preferBrowserSpeech]
  );

  const captureMotionSnapshot = useCallback(
    async (
      summary: string,
      metrics: LiveObservationMetrics | null,
      cameraLabel: string,
      aiInstructionText?: string
    ) => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;

      const frameW = 640;
      const frameH = Math.round((video.videoHeight / video.videoWidth) * frameW) || 360;
      const footerH = 56;

      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = frameW;
      snapCanvas.height = frameH + footerH;
      const ctx = snapCanvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, frameW, frameH);

      const nowTs = Date.now();
      const dt = new Date(nowTs);
      const classroomLabel = settings?.classroomLabel || 'Classroom 1';
      const motionScore = metrics?.motionScore ?? 0;
      const approximateParticipants = metrics?.approximateParticipants ?? 0;
      const seatedParticipating = metrics?.seatedParticipating ?? 0;
      const standingOrMovingCount = metrics?.standingOrMovingCount ?? 0;
      const handsRaisedCount = metrics?.handsRaisedCount ?? 0;

      // Bake readable classroom metadata caption bar directly into the saved JPEG photo
      ctx.fillStyle = '#060d1a';
      ctx.fillRect(0, frameH, frameW, footerH);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, frameH, frameW, 2);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(
        `${TRANSLATIONS[language].schoolName} · ${classroomLabel} · ${dt.toLocaleDateString()} ${dt.toLocaleTimeString()}`,
        12,
        frameH + 22
      );

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '12px sans-serif';
      ctx.fillText(
        `${summary.slice(0, 44)} · Motion ${motionScore}% · Approx ${approximateParticipants} · Moving ${standingOrMovingCount} · Hands ${handsRaisedCount}`,
        12,
        frameH + 42
      );

      const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.84);
      const stamp = new Date(nowTs).toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `bhikhapura_motion_${stamp}.jpg`;
      const id = `snap_${nowTs}_${Math.random().toString(36).slice(2, 6)}`;

      if (settings?.autoDownloadSnapshot) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      const nextSnap: MotionSnapshot = {
        id,
        capturedAt: nowTs,
        dataUrl,
        fileName,
        classroomLabel,
        summary,
        motionScore,
        approximateParticipants,
        seatedParticipating,
        standingOrMovingCount,
        handsRaisedCount,
        groupActivityDetected: Boolean(metrics?.groupActivityDetected),
        possibleSafetyConcern: Boolean(metrics?.possibleSafetyConcern),
        aiInstructionText,
        cameraLabel,
        deliveryStatus: 'local_only',
      };

      setSnapshots((prev) => [nextSnap, ...prev].slice(0, 12));
    },
    [
      settings?.autoDownloadSnapshot,
      settings?.classroomLabel,
      language,
    ]
  );

  const triggerMovementInstruction = useCallback(
    async (metrics: LiveObservationMetrics, manualTrigger: boolean) => {
      if (!user || generatingInstructionRef.current) return;
      if (!manualTrigger && (!settings?.voiceAnnouncementsEnabled || !settings?.autoVoiceOnMotionEnabled)) {
        return;
      }

      generatingInstructionRef.current = true;
      setGeneratingInstruction(true);
      setVoiceError('');

      try {
        if (manualTrigger && !settings?.voiceAnnouncementsEnabled) {
          void updateClassroomSettings(user.uid, { voiceAnnouncementsEnabled: true }).catch(
            () => undefined
          );
        }

        const aiResult = await generateMovementInstruction(metrics, language);
        setLastAiInstruction(aiResult);
        lastMovementPatternRef.current = metrics.movementPattern;

        setSpeakingText(aiResult.instructionText);
        const speechResult = await speakWithGeminiOrBrowser(
          aiResult.instructionText,
          language,
          preferBrowserSpeech
        );
        if (speechResult.error) {
          setVoiceError(speechResult.error);
        }

        await logTeacherAnnouncement({
          teacherId: user.uid,
          classroomLabel: settings?.classroomLabel || 'Classroom 1',
          language,
          messageText: aiResult.instructionText,
          deliveryMethod: speechResult.deliveryMethod,
        });
      } catch (err) {
        setVoiceError(err instanceof Error ? err.message : 'AI movement guidance playback failed.');
      } finally {
        setSpeakingText(null);
        generatingInstructionRef.current = false;
        setGeneratingInstruction(false);
      }
    },
    [
      user,
      settings?.voiceAnnouncementsEnabled,
      settings?.autoVoiceOnMotionEnabled,
      settings?.classroomLabel,
      language,
      preferBrowserSpeech,
    ]
  );

  // 3. Real-time Computer Vision Analysis Loop (~4 FPS while connected)
  useEffect(() => {
    if (cameraStatus !== 'connected' || visionStatus !== 'ready' || !user) {
      return;
    }

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const engine = visionEngineRef.current;
      if (!video || !engine) return;

      const metrics = engine.analyzeFrame(video, overlayCanvasRef.current);
      if (!metrics) return;

      setLiveMetrics(metrics);

      // Determine sensitivity thresholds
      const sens = settings?.alertSensitivity || 'medium';
      const motionLimit = sens === 'high' ? 35 : sens === 'medium' ? 50 : 68;
      const busyLimit = sens === 'high' ? 45 : sens === 'medium' ? 60 : 75;

      const now = Date.now();
      const cameraLabel =
        availableDevices.find((d) => d.deviceId === selectedDeviceId)?.label ||
        'Classroom Camera';
      const classroomLabel = settings?.classroomLabel || 'Classroom 1';

      const maybeEmitAlert = (
        alertType: AlertType,
        enabled: boolean,
        condition: boolean,
        severity: AlertSeverity
      ) => {
        if (!enabled || !condition) return;
        const lastAt = lastAlertSentRef.current[alertType] || 0;
        if (now - lastAt < 25_000) return; // 25s cooldown per alert type
        lastAlertSentRef.current[alertType] = now;

        void createClassroomAlert({
          teacherId: user.uid,
          classroomLabel,
          cameraLabel,
          alertType,
          severity,
          confidence: metrics.confidence,
          approximateParticipants: metrics.approximateParticipants,
          summary: TRANSLATIONS[language].alertMessages[alertType],
        }).catch(() => undefined);
      };

      maybeEmitAlert(
        'safetyConcern',
        settings?.alertSafetyConcern ?? true,
        metrics.possibleSafetyConcern,
        'urgent'
      );
      maybeEmitAlert(
        'handRaised',
        settings?.alertHandRaised ?? true,
        metrics.handsRaisedCount > 0,
        'info'
      );
      maybeEmitAlert(
        'movingAround',
        settings?.alertMovingAround ?? true,
        metrics.standingOrMovingCount >= 2 || metrics.motionScore > motionLimit,
        'attention'
      );
      maybeEmitAlert(
        'noisy',
        settings?.alertNoisy ?? true,
        metrics.busynessEstimate > busyLimit,
        'attention'
      );
      maybeEmitAlert(
        'needsAttention',
        settings?.alertNeedsAttention ?? true,
        metrics.appearingDistractedCount >= 2,
        'info'
      );

      // Latch & accumulate recorded motion / classroom activity (never drops back to 0)
      const canRecord = (key: string, windowMs = 2500) => {
        const last = lastRecordedEventRef.current[key] || 0;
        if (now - last >= windowMs) {
          lastRecordedEventRef.current[key] = now;
          return true;
        }
        return false;
      };

      const hasMotion = metrics.motionScore >= 8 || metrics.standingOrMovingCount > 0;
      const incMotion = hasMotion && canRecord('motion', 2500) ? 1 : 0;
      const incSeated = metrics.seatedParticipating > 0 && canRecord('seated', 4000) ? 1 : 0;
      const incHand = metrics.handsRaisedCount > 0 && canRecord('hand', 2500) ? 1 : 0;
      const incStanding =
        (metrics.standingOrMovingCount > 0 || metrics.motionScore >= 18) &&
        canRecord('standing', 2500)
          ? 1
          : 0;
      const incDistracted =
        metrics.appearingDistractedCount > 0 && canRecord('distracted', 4000) ? 1 : 0;
      const incGroup = metrics.groupActivityDetected && canRecord('group', 4000) ? 1 : 0;
      const incCrowding =
        metrics.crowdingOrUnusualMotion && canRecord('crowding', 3000) ? 1 : 0;
      const incSafety = metrics.possibleSafetyConcern && canRecord('safety', 3000) ? 1 : 0;

      if (
        incMotion ||
        incSeated ||
        incHand ||
        incStanding ||
        incDistracted ||
        incGroup ||
        incCrowding ||
        incSafety ||
        metrics.approximateParticipants > 0 ||
        metrics.motionScore > 0
      ) {
        setRecordedStats((prev) => ({
          motionEvents: prev.motionEvents + incMotion,
          peakMotionScore: Math.max(prev.peakMotionScore, metrics.motionScore),
          peakParticipants: Math.max(
            prev.peakParticipants,
            metrics.approximateParticipants
          ),
          seatedEvents: prev.seatedEvents + incSeated,
          handRaisedEvents: prev.handRaisedEvents + incHand,
          standingMovingEvents: prev.standingMovingEvents + incStanding,
          distractedEvents: prev.distractedEvents + incDistracted,
          groupActivityEvents: prev.groupActivityEvents + incGroup,
          crowdingEvents: prev.crowdingEvents + incCrowding,
          safetyEvents: prev.safetyEvents + incSafety,
          lastMotionAt: hasMotion ? now : prev.lastMotionAt,
        }));
      }

      const d = pendingDeltaRef.current;
      d.totalDelta += incMotion + incSeated + incHand + incGroup;
      d.seatedDelta += incSeated;
      d.handDelta += incHand;
      d.standingDelta += incStanding;
      d.groupDelta += incGroup;
      d.attentionDelta += incCrowding;
      d.safetyDelta += incSafety;
      d.peakParticipants = Math.max(
        d.peakParticipants,
        dailySummary?.peakApproximateParticipants ?? 0,
        metrics.approximateParticipants
      );

      if (now - lastMinuteTickRef.current >= 60_000) {
        lastMinuteTickRef.current = now;
        d.minutesDelta += 1;
      }

      // Auto-capture snapshot & auto-download / notify phone on motion (12s cooldown)
      if (
        settings?.autoSnapshotOnMotion &&
        (hasMotion || metrics.handsRaisedCount > 0 || metrics.possibleSafetyConcern) &&
        now - lastSnapshotAtRef.current >= 12_000
      ) {
        lastSnapshotAtRef.current = now;
        const snapSummary = metrics.possibleSafetyConcern
          ? TRANSLATIONS[language].alertMessages.safetyConcern
          : metrics.handsRaisedCount > 0
            ? TRANSLATIONS[language].alertMessages.handRaised
            : TRANSLATIONS[language].alertMessages.movingAround;
        void captureMotionSnapshot(
          snapSummary,
          metrics,
          cameraLabel,
          lastAiInstruction?.instructionText
        );
      }

      // Auto AI Voice guidance tailored to confirmed MAJORITY movement pattern (when enabled)
      const hasConfirmedMajority = metrics.consensusConfidence >= 50;
      const patternChanged = metrics.movementPattern !== lastMovementPatternRef.current;
      const needsVoiceForPattern =
        metrics.movementPattern !== 'calm_learning' ||
        (patternChanged && lastMovementPatternRef.current !== 'calm_learning');
      const voiceCooldownMs = patternChanged ? 8_000 : 16_000;

      if (
        settings?.voiceAnnouncementsEnabled &&
        settings?.autoVoiceOnMotionEnabled &&
        !speakingText &&
        !generatingInstructionRef.current &&
        hasConfirmedMajority &&
        needsVoiceForPattern &&
        (metrics.approximateParticipants > 0 || metrics.motionScore >= 15) &&
        now - lastAutoVoiceAtRef.current >= voiceCooldownMs
      ) {
        lastAutoVoiceAtRef.current = now;
        lastMovementPatternRef.current = metrics.movementPattern;
        void triggerMovementInstruction(metrics, false);
      }

      // Persist accumulated motion & activity deltas every 5 seconds so nothing is lost
      if (now - lastSummaryFlushRef.current >= 5_000) {
        lastSummaryFlushRef.current = now;
        flushPendingSummary();
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [
    cameraStatus,
    visionStatus,
    user,
    settings,
    availableDevices,
    selectedDeviceId,
    language,
    speakingText,
    dailySummary?.peakApproximateParticipants,
    flushPendingSummary,
    captureMotionSnapshot,
    triggerMovementInstruction,
    lastAiInstruction?.instructionText,
  ]);

  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    if (user) {
      void updateUserLanguage(user.uid, newLang).catch(() => undefined);
    }
  };

  const handleUpdateSettings = async (
    updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (!user) return;
    await updateClassroomSettings(user.uid, updates);
  };

  const handleAuthorizeCurrentCamera = async (zoneName: string) => {
    if (!user || !selectedDeviceId) return;
    const label =
      availableDevices.find((d) => d.deviceId === selectedDeviceId)?.label ||
      'Authorized Webcam';
    await saveAuthorizedCamera(user.uid, selectedDeviceId, label, zoneName);
  };

  const handleVerifyWithCloud = async () => {
    if (!videoRef.current || !settings?.cloudVerificationEnabled) return;
    const video = videoRef.current;
    if (video.readyState < 2 || video.videoWidth === 0) return;

    setCloudVerifying(true);
    setCloudError('');
    try {
      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = 640;
      snapCanvas.height = Math.round((video.videoHeight / video.videoWidth) * 640) || 360;
      const ctx = snapCanvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);
      const dataUrl = snapCanvas.toDataURL('image/jpeg', 0.78);
      const base64 = dataUrl.split(',')[1];

      const localSummary = liveMetrics
        ? `Approx participants: ${liveMetrics.approximateParticipants}, seated: ${liveMetrics.seatedParticipating}, hands raised: ${liveMetrics.handsRaisedCount}, standing/moving: ${liveMetrics.standingOrMovingCount}`
        : 'Live frame check';

      const res = await fetch('/api/vision/verify-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          language,
          localSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCloudError(json.error || 'Scene verification failed.');
      } else {
        setCloudVerificationResult(json as CloudVerificationResult);
      }
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to verify frame.');
    } finally {
      setCloudVerifying(false);
    }
  };

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInTeacherWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    disconnectCamera();
    stopActiveAnnouncementAudio();
    clearGoogleChatAccessToken();
    setChatToken(null);
    setChatAccountEmail(null);
    setChatSpaces([]);
    setSelectedSpaceName('');
    setChatMessages([]);
    setChatMemberships([]);
    await signOutTeacher();
  };

  // Google Chat API Handlers
  const handleChatApiFailure = useCallback((err: unknown) => {
    if (err instanceof GoogleChatApiError) {
      if (err.status === 401 || err.code === 'CHAT_UNAUTHENTICATED') {
        clearGoogleChatAccessToken();
        setChatToken(null);
        setChatSpaces([]);
        setSelectedSpaceName('');
        setChatMessages([]);
        setChatMemberships([]);
      }
      setChatError({
        message: err.message,
        code: err.code,
        consoleUrl: err.consoleUrl,
      });
    } else {
      setChatError({
        message: err instanceof Error ? err.message : 'Google Chat request failed.',
      });
    }
  }, []);

  const loadChatMessages = useCallback(
    async (token: string, spaceName: string) => {
      if (!spaceName) return;
      setLoadingMessages(true);
      setChatError(null);
      try {
        const res = await listGoogleChatMessages(token, spaceName);
        setChatMessages(res.messages);
        setChatMemberships(res.memberships);
      } catch (err) {
        handleChatApiFailure(err);
      } finally {
        setLoadingMessages(false);
      }
    },
    [handleChatApiFailure]
  );

  const loadChatSpaces = useCallback(
    async (token: string) => {
      setLoadingSpaces(true);
      setChatError(null);
      try {
        const fetched = await listGoogleChatSpaces(token);
        setChatSpaces(fetched);
        setSelectedSpaceName((prev) => {
          const stillExists = fetched.some((s) => s.name === prev);
          const next = stillExists ? prev : fetched[0]?.name || '';
          if (next) {
            void loadChatMessages(token, next);
          } else {
            setChatMessages([]);
            setChatMemberships([]);
          }
          return next;
        });
      } catch (err) {
        handleChatApiFailure(err);
      } finally {
        setLoadingSpaces(false);
      }
    },
    [handleChatApiFailure, loadChatMessages]
  );

  const handleConnectGoogleChat = async () => {
    setConnectingChat(true);
    setChatError(null);
    setChatNotice('');
    try {
      const { accessToken, email } = await connectGoogleChatWithGoogle();
      setChatToken(accessToken);
      setChatAccountEmail(email);
      await loadChatSpaces(accessToken);
    } catch (err) {
      setChatError({
        message:
          err instanceof Error
            ? err.message
            : 'Unable to authorize Google Chat. Please allow pop-ups and try again.',
      });
    } finally {
      setConnectingChat(false);
    }
  };

  const handleDisconnectGoogleChat = () => {
    clearGoogleChatAccessToken();
    setChatToken(null);
    setChatAccountEmail(null);
    setChatSpaces([]);
    setSelectedSpaceName('');
    setChatMessages([]);
    setChatMemberships([]);
    setChatError(null);
    setChatNotice('');
  };

  const handleSelectChatSpace = (spaceName: string) => {
    setSelectedSpaceName(spaceName);
    setChatNotice('');
    if (chatToken) {
      void loadChatMessages(chatToken, spaceName);
    }
  };

  const handleReactToChatMessage = async (messageName: string, unicode: string) => {
    if (!chatToken || !selectedSpaceName) return;
    try {
      await reactToGoogleChatMessage(chatToken, selectedSpaceName, messageName, unicode);
      await loadChatMessages(chatToken, selectedSpaceName);
    } catch (err) {
      handleChatApiFailure(err);
    }
  };

  const handleConfirmChatAction = async () => {
    if (!pendingChatAction || !chatToken) return;
    setExecutingChatAction(true);
    setChatError(null);
    setChatNotice('');
    try {
      if (pendingChatAction.kind === 'create_space') {
        const created = await createGoogleChatSpace(chatToken, pendingChatAction.displayName);
        await loadChatSpaces(chatToken);
        if (created?.name) {
          setSelectedSpaceName(created.name);
          await loadChatMessages(chatToken, created.name);
        }
        setChatNotice(`Created Google Chat space "${pendingChatAction.displayName}".`);
      } else if (pendingChatAction.kind === 'send_message') {
        const res = await sendGoogleChatMessage(chatToken, pendingChatAction.spaceName, {
          text: pendingChatAction.text,
          snapshot: pendingChatAction.snapshot,
        });
        if (pendingChatAction.spaceName === selectedSpaceName) {
          await loadChatMessages(chatToken, pendingChatAction.spaceName);
        }
        setChatNotice(
          res.attachmentAttached
            ? `Sent message and snapshot photo to ${pendingChatAction.spaceDisplayName}.`
            : res.attachmentWarning
              ? `Sent message to ${pendingChatAction.spaceDisplayName}. (${res.attachmentWarning})`
              : `Sent message to ${pendingChatAction.spaceDisplayName}.`
        );
      } else if (pendingChatAction.kind === 'delete_message') {
        await deleteGoogleChatMessage(
          chatToken,
          pendingChatAction.spaceName,
          pendingChatAction.messageName
        );
        await loadChatMessages(chatToken, pendingChatAction.spaceName);
        setChatNotice('Message deleted from Google Chat.');
      }
      setPendingChatAction(null);
    } catch (err) {
      setPendingChatAction(null);
      handleChatApiFailure(err);
    } finally {
      setExecutingChatAction(false);
    }
  };

  // Loading gate while Firebase Auth initializes
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060d1a] text-slate-200 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <SchoolCrest className="w-8 h-8" />
          <span>Loading Bhikhapura Smart Classroom AI...</span>
        </div>
      </div>
    );
  }

  // Teacher Sign-In Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#060d1a] text-slate-100 flex flex-col justify-between p-6">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
          <div className="flex items-center gap-3">
            <SchoolCrest className="w-9 h-9 shrink-0" />
            <span className="font-display font-bold text-lg text-slate-100 whitespace-nowrap">
              {t.schoolName}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0b1528] rounded-lg border border-sky-900/40">
            {(
              [
                { id: 'gu', label: 'ગુજરાતી' },
                { id: 'hi', label: 'हिन्दी' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLanguage(opt.id)}
                className={`min-h-[38px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === opt.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <main className="max-w-4xl w-full mx-auto my-auto py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-50 leading-tight text-balance">
              {t.signInTitle}
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">{t.signInDesc}</p>

            <div className="pt-2 space-y-3">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="min-h-[52px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-base transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-5 h-5" />
                {signingIn ? 'Signing in...' : t.signInButton}
              </button>

              {authError && <p className="text-sm text-red-400">{authError}</p>}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-sky-300">
              {t.privacyGuaranteesTitle}
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
              {t.privacyRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </main>

        <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 py-2">
          {t.schoolName} · {t.appTitle}
        </footer>
      </div>
    );
  }

  const pendingAlerts = alerts.filter((a) => a.verificationStatus === 'pending_verification');

  return (
    <div className="min-h-screen bg-[#060d1a] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="border-b border-sky-900/40 bg-[#081021]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('monitor')}
            className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 text-left"
          >
            {t.schoolName}
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'monitor', label: t.navLiveMonitor },
                { id: 'alerts', label: t.navAlerts },
                { id: 'voice', label: t.navVoice },
                { id: 'summary', label: t.navSummary },
                { id: 'chat', label: t.navChat },
                { id: 'privacy', label: t.navPrivacy },
              ] as const
            ).map((navItem) => {
              const isActive = activeTab === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => setActiveTab(navItem.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-sky-400 text-sky-300 font-semibold'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b1528] hover:bg-slate-800 border border-sky-900/50 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.signOutButton}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Context & Multilingual Toolbar (Below Header) */}
      <div className="border-b border-sky-900/30 bg-[#060d1a]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <SchoolCrest className="w-6 h-6 shrink-0" />
            <span className="text-sm font-semibold text-slate-100">{t.appTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{settings?.classroomLabel || 'Classroom 1'}</span>
            <span aria-hidden="true">·</span>
            <span>{user.displayName || 'Teacher'}</span>
            <span aria-hidden="true">·</span>
            <span className={cameraStatus === 'connected' ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
              {t.cameraStatuses[cameraStatus]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-400">{activeDateKey}</span>
          </div>

          {/* Segmented Language Switcher (GU | HI | EN) */}
          <div className="flex items-center gap-1 p-1 bg-[#0b1528] rounded-lg border border-sky-900/40">
            {(
              [
                { id: 'gu', label: 'ગુજરાતી' },
                { id: 'hi', label: 'हिन्दी' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleLanguageChange(opt.id)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === opt.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tablet/Mobile Tab Bar */}
        <div className="lg:hidden max-w-[1440px] mx-auto px-4 pb-3 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'monitor', label: t.navLiveMonitor },
              { id: 'alerts', label: t.navAlerts },
              { id: 'voice', label: t.navVoice },
              { id: 'summary', label: t.navSummary },
              { id: 'chat', label: t.navChat },
              { id: 'privacy', label: t.navPrivacy },
            ] as const
          ).map((navItem) => (
            <button
              key={navItem.id}
              type="button"
              onClick={() => setActiveTab(navItem.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === navItem.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-[#0b1528] border border-sky-900/40 text-slate-300'
              }`}
            >
              {navItem.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Dashboard Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {firestoreError && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-sm text-red-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="break-words">{firestoreError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFirestoreError('')}
              className="text-xs font-semibold text-red-300 hover:text-white whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'monitor' && (
          <>
            <CameraMonitorPanel
              language={language}
              videoRef={videoRef}
              overlayCanvasRef={overlayCanvasRef}
              cameraStatus={cameraStatus}
              cameraError={cameraError}
              availableDevices={availableDevices}
              selectedDeviceId={selectedDeviceId}
              authorizedCameras={authorizedCameras}
              visionStatus={visionStatus}
              visionError={visionError}
              liveMetrics={liveMetrics}
              recordedStats={recordedStats}
              lastAiInstruction={lastAiInstruction}
              generatingInstruction={generatingInstruction}
              settings={settings}
              cloudVerificationResult={cloudVerificationResult}
              cloudVerifying={cloudVerifying}
              cloudError={cloudError}
              onConnectCamera={connectCamera}
              onDisconnectCamera={disconnectCamera}
              onSelectDevice={setSelectedDeviceId}
              onRefreshDevices={refreshDevices}
              onAuthorizeCurrentCamera={handleAuthorizeCurrentCamera}
              onVerifyWithCloud={handleVerifyWithCloud}
              onTriggerMovementInstruction={() => {
                if (liveMetrics) {
                  void triggerMovementInstruction(liveMetrics, true);
                }
              }}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />

            <MotionSnapshotsPanel
              language={language}
              isCameraConnected={cameraStatus === 'connected'}
              settings={settings}
              snapshots={snapshots}
              onUpdateSettings={handleUpdateSettings}
              onCaptureNow={() =>
                void captureMotionSnapshot(
                  liveMetrics?.possibleSafetyConcern
                    ? t.alertMessages.safetyConcern
                    : t.alertMessages.movingAround,
                  liveMetrics,
                  availableDevices.find((d) => d.deviceId === selectedDeviceId)?.label ||
                    'Classroom Camera',
                  lastAiInstruction?.instructionText
                )
              }
              onRemoveSnapshot={(id) =>
                setSnapshots((prev) => prev.filter((item) => item.id !== id))
              }
            />

            {/* Overview Strip: Recent Alerts + Quick Teacher-Approved Gujarati Announcements + Daily Snapshot */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recent Alerts Preview */}
              <div className="lg:col-span-5 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-sky-900/40">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-sky-400" />
                    <h3 className="text-base font-semibold text-slate-100">{t.alertsTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('alerts')}
                    className="text-xs text-sky-400 hover:text-sky-300 font-medium whitespace-nowrap"
                  >
                    Open All ({alerts.length})
                  </button>
                </div>

                {pendingAlerts.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">{t.alertsEmpty}</p>
                ) : (
                  <div className="divide-y divide-sky-900/30">
                    {pendingAlerts.slice(0, 3).map((alert) => (
                      <div key={alert.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm text-slate-200 truncate">{alert.summary}</p>
                          <p className="text-xs text-slate-400 font-mono-tabular">
                            {alert.approximateParticipants} approx. · {Math.round(alert.confidence * 100)}%
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void updateAlertVerification(user.uid, alert.id, 'verified')}
                          className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {t.verifyBtn}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Gujarati Teacher Announcement Controls */}
              <div className="lg:col-span-4 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-sky-900/40">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-sky-400" />
                    <h3 className="text-base font-semibold text-slate-100">
                      {t.voiceAssistantTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('voice')}
                    className="text-xs text-sky-400 hover:text-sky-300 font-medium whitespace-nowrap"
                  >
                    Controls
                  </button>
                </div>

                {!settings?.voiceAnnouncementsEnabled ? (
                  <div className="space-y-3">
                    <p className="text-xs text-amber-200 leading-relaxed">
                      {t.voiceDisabledWarning}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateSettings({ voiceAnnouncementsEnabled: true })
                      }
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors"
                    >
                      {t.voiceEnableToggle}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {ANNOUNCEMENT_PRESETS.slice(0, 3).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={Boolean(speakingText)}
                        onClick={() => void handleApproveAndSpeak(preset.gu, 'gu')}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-lg bg-[#060d1a] hover:bg-[#0f1d35] border border-sky-900/40 text-left text-xs font-semibold text-slate-100 flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="truncate">{preset.gu}</span>
                        <span className="text-sky-400 shrink-0">{t.speakNowBtn}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Daily Snapshot */}
              <div className="lg:col-span-3 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-sky-900/40">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-sky-400" />
                    <h3 className="text-base font-semibold text-slate-100">
                      {t.dailySummaryTitle}
                    </h3>
                  </div>
                </div>
                <div className="divide-y divide-sky-900/30 text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">{t.totalObservationsLabel}</span>
                    <span className="font-mono-tabular font-semibold text-slate-100">
                      {dailySummary?.totalObservations ?? 0}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">{t.peakParticipantsLabel}</span>
                    <span className="font-mono-tabular font-semibold text-sky-300">
                      {dailySummary?.peakApproximateParticipants ?? 0}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-400">{t.announcementsStatLabel}</span>
                    <span className="font-mono-tabular font-semibold text-slate-100">
                      {dailySummary?.announcementsDelivered ?? 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'alerts' && (
          <SmartAlertsPanel
            language={language}
            alerts={alerts}
            settings={settings}
            onVerifyAlert={(alertId, status, note) =>
              void updateAlertVerification(user.uid, alertId, status, note)
            }
            onUpdateSettings={(updates) => void handleUpdateSettings(updates)}
          />
        )}

        {activeTab === 'voice' && (
          <VoiceAssistantPanel
            language={language}
            settings={settings}
            logs={announcementLogs}
            speakingText={speakingText}
            voiceError={voiceError}
            preferBrowserSpeech={preferBrowserSpeech}
            onTogglePreferBrowserSpeech={setPreferBrowserSpeech}
            onUpdateSettings={(updates) => void handleUpdateSettings(updates)}
            onApproveAndSpeak={(text, lang) => void handleApproveAndSpeak(text, lang)}
          />
        )}

        {activeTab === 'summary' && (
          <DailySummaryPanel language={language} summary={dailySummary} />
        )}

        {activeTab === 'chat' && (
          <GoogleChatPanel
            language={language}
            chatToken={chatToken}
            chatAccountEmail={chatAccountEmail}
            connectingChat={connectingChat}
            spaces={chatSpaces}
            loadingSpaces={loadingSpaces}
            selectedSpaceName={selectedSpaceName}
            messages={chatMessages}
            memberships={chatMemberships}
            loadingMessages={loadingMessages}
            chatError={chatError}
            chatNotice={chatNotice}
            onConnectGoogleChat={() => void handleConnectGoogleChat()}
            onDisconnectGoogleChat={handleDisconnectGoogleChat}
            onRefreshSpaces={() => {
              if (chatToken) void loadChatSpaces(chatToken);
            }}
            onSelectSpace={handleSelectChatSpace}
            onRefreshMessages={() => {
              if (chatToken && selectedSpaceName) {
                void loadChatMessages(chatToken, selectedSpaceName);
              }
            }}
            onReactToMessage={(msgName, unicode) =>
              void handleReactToChatMessage(msgName, unicode)
            }
            onRequestAction={setPendingChatAction}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyConsentPanel
            language={language}
            settings={settings}
            authorizedCameras={authorizedCameras}
            onSaveSettings={handleUpdateSettings}
            onRemoveCamera={(camId) => void removeAuthorizedCamera(user.uid, camId)}
          />
        )}
      </main>

      <ChatConfirmModal
        language={language}
        action={pendingChatAction}
        busy={executingChatAction}
        onCancel={() => {
          if (!executingChatAction) setPendingChatAction(null);
        }}
        onConfirm={() => void handleConfirmChatAction()}
      />
    </div>
  );
}
