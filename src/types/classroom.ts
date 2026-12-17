export type Language = 'gu' | 'hi' | 'en';

export type AlertSeverity = 'info' | 'attention' | 'urgent';

export type AlertType =
  | 'noisy'
  | 'movingAround'
  | 'needsAttention'
  | 'handRaised'
  | 'safetyConcern'
  | 'groupActivity';

export type VerificationStatus = 'pending_verification' | 'verified' | 'dismissed';

export type AlertSensitivity = 'low' | 'medium' | 'high';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: 'teacher' | 'admin';
  preferredLanguage: Language;
  schoolName: string;
  classroomName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassroomSettings {
  teacherId: string;
  schoolAuthorized: boolean;
  parentConsentConfirmed: boolean;
  authorizationSignedBy: string;
  classroomLabel: string;
  voiceAnnouncementsEnabled: boolean;
  requireTeacherApprovalForVoice: boolean;
  cloudVerificationEnabled: boolean;
  alertSensitivity: AlertSensitivity;
  alertNoisy: boolean;
  alertMovingAround: boolean;
  alertNeedsAttention: boolean;
  alertHandRaised: boolean;
  alertSafetyConcern: boolean;
  autoSnapshotOnMotion?: boolean;
  autoDownloadSnapshot?: boolean;
  autoVoiceOnMotionEnabled?: boolean;
  notifyPhoneNumber?: string;
  notifyChannel?: 'whatsapp' | 'sms' | 'both';
  autoSendPhoneAlert?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuthorizedCamera {
  id: string;
  teacherId: string;
  deviceId: string;
  label: string;
  zoneName: string;
  authorized: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassroomAlert {
  id: string;
  teacherId: string;
  classroomLabel: string;
  cameraLabel: string;
  alertType: AlertType;
  severity: AlertSeverity;
  confidence: number;
  approximateParticipants: number;
  summary: string;
  verificationStatus: VerificationStatus;
  teacherNote: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface DailySummary {
  id: string;
  teacherId: string;
  dateKey: string;
  classroomLabel: string;
  totalObservations: number;
  seatedParticipatingCount: number;
  handRaisedEvents: number;
  standingMovingEvents: number;
  groupActivityEvents: number;
  attentionCheckEvents: number;
  safetyCheckEvents: number;
  verifiedAlertsCount: number;
  dismissedAlertsCount: number;
  announcementsDelivered: number;
  peakApproximateParticipants: number;
  monitoringMinutes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnnouncementLog {
  id: string;
  teacherId: string;
  classroomLabel: string;
  language: Language;
  messageText: string;
  deliveryMethod: 'gemini_tts' | 'browser_speech';
  approvedByTeacher: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export type CameraConnectionStatus =
  | 'disconnected'
  | 'requesting_permission'
  | 'connected'
  | 'permission_denied'
  | 'no_device_found'
  | 'error';

export type VisionEngineStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

export type MovementPattern =
  | 'calm_learning'
  | 'gentle_fidgeting'
  | 'standing_walking'
  | 'active_group_work'
  | 'high_movement_running'
  | 'hand_raised_question'
  | 'safety_rush';

export interface LiveObservationMetrics {
  timestamp: number;
  approximateParticipants: number;
  seatedParticipating: number;
  handsRaisedCount: number;
  standingOrMovingCount: number;
  appearingDistractedCount: number;
  groupActivityDetected: boolean;
  crowdingOrUnusualMotion: boolean;
  possibleSafetyConcern: boolean;
  motionScore: number; // 0..100 real frame-diff + pose velocity
  busynessEstimate: number; // 0..100 visual activity proxy (no microphone!)
  confidence: number; // 0..1
  requiresTeacherVerification: boolean;
  observationNoteKey: string;
  movementPattern: MovementPattern;
  majorityRatio: number; // 0..100 percentage of detected students in the majority state
  majorityStateLabel: string;
  consensusConfidence: number; // 0..100 temporal majority agreement across recent frames
}

export interface AiMovementInstruction {
  instructionText: string;
  movementSummary: string;
  movementPattern: MovementPattern;
  timestamp: number;
  source: 'gemini_ai' | 'local_rule';
}

export interface RecordedActivityStats {
  motionEvents: number;
  peakMotionScore: number;
  peakParticipants: number;
  seatedEvents: number;
  handRaisedEvents: number;
  standingMovingEvents: number;
  distractedEvents: number;
  groupActivityEvents: number;
  crowdingEvents: number;
  safetyEvents: number;
  lastMotionAt: number | null;
}

export interface CloudVerificationResult {
  approximateParticipants: number;
  seatedParticipating: boolean;
  handsRaisedObserved: number;
  standingOrMovingObserved: number;
  groupActivityObserved: boolean;
  crowdingOrSafetyFlag: boolean;
  needsTeacherVerification: boolean;
  observationSummary: string;
  suggestedAction: string;
}

export interface MotionSnapshot {
  id: string;
  capturedAt: number;
  dataUrl: string;
  fileName: string;
  classroomLabel: string;
  summary: string;
  motionScore: number;
  approximateParticipants: number;
  seatedParticipating: number;
  standingOrMovingCount: number;
  handsRaisedCount: number;
  groupActivityDetected: boolean;
  possibleSafetyConcern: boolean;
  aiInstructionText?: string;
  cameraLabel: string;
  deliveryStatus:
    | 'local_only'
    | 'sent_whatsapp'
    | 'sent_sms'
    | 'sent_both'
    | 'gateway_unavailable';
  deliveryMessage?: string;
}

export interface GatewayCapabilities {
  geminiConfigured: boolean;
  twilioSmsConfigured: boolean;
  twilioWhatsappConfigured: boolean;
}

export interface GoogleChatSpace {
  name: string;
  type?: string;
  spaceType?: 'SPACE' | 'GROUP_CHAT' | 'DIRECT_MESSAGE' | string;
  displayName?: string;
  spaceThreadingState?: string;
  singleUserBotDm?: boolean;
  membershipCount?: {
    joinedDirectHumanUserCount?: number;
    joinedGroupCount?: number;
  };
}

export interface GoogleChatEmojiReactionSummary {
  emoji?: {
    unicode?: string;
  };
  reactionCount?: number;
}

export interface GoogleChatAttachment {
  name?: string;
  contentName?: string;
  contentType?: string;
  thumbnailUri?: string;
  downloadUri?: string;
}

export interface GoogleChatMessage {
  name: string;
  sender?: {
    name?: string;
    displayName?: string;
    type?: 'HUMAN' | 'BOT' | string;
  };
  createTime?: string;
  text?: string;
  formattedText?: string;
  emojiReactionSummaries?: GoogleChatEmojiReactionSummary[];
  attachment?: GoogleChatAttachment[];
}

export interface GoogleChatMember {
  name: string;
  state?: string;
  role?: string;
  member?: {
    name?: string;
    displayName?: string;
    type?: string;
  };
}

export type GoogleChatPendingAction =
  | {
      kind: 'send_message';
      spaceName: string;
      spaceDisplayName: string;
      text: string;
      snapshot?: MotionSnapshot | null;
      title: string;
      description: string;
    }
  | {
      kind: 'create_space';
      displayName: string;
      title: string;
      description: string;
    }
  | {
      kind: 'delete_message';
      spaceName: string;
      spaceDisplayName: string;
      messageName: string;
      messagePreview: string;
      title: string;
      description: string;
    };
