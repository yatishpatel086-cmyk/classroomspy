import { useState, type RefObject } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  Hand,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  AiMovementInstruction,
  AuthorizedCamera,
  CameraConnectionStatus,
  ClassroomSettings,
  CloudVerificationResult,
  Language,
  LiveObservationMetrics,
  RecordedActivityStats,
  VisionEngineStatus,
} from '../types/classroom';

interface CameraMonitorPanelProps {
  language: Language;
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraConnectionStatus;
  cameraError: string;
  availableDevices: MediaDeviceInfo[];
  selectedDeviceId: string;
  authorizedCameras: AuthorizedCamera[];
  visionStatus: VisionEngineStatus;
  visionError: string;
  liveMetrics: LiveObservationMetrics | null;
  recordedStats: RecordedActivityStats;
  lastAiInstruction: AiMovementInstruction | null;
  generatingInstruction: boolean;
  settings: ClassroomSettings | null;
  cloudVerificationResult: CloudVerificationResult | null;
  cloudVerifying: boolean;
  cloudError: string;
  onConnectCamera: (deviceId?: string) => void;
  onDisconnectCamera: () => void;
  onSelectDevice: (deviceId: string) => void;
  onRefreshDevices: () => void;
  onAuthorizeCurrentCamera: (zoneName: string) => void;
  onVerifyWithCloud: () => void;
  onTriggerMovementInstruction: () => void;
  onNavigateTab: (tab: 'privacy') => void;
}

export function CameraMonitorPanel({
  language,
  videoRef,
  overlayCanvasRef,
  cameraStatus,
  cameraError,
  availableDevices,
  selectedDeviceId,
  authorizedCameras,
  visionStatus,
  visionError,
  liveMetrics,
  recordedStats,
  lastAiInstruction,
  generatingInstruction,
  settings,
  cloudVerificationResult,
  cloudVerifying,
  cloudError,
  onConnectCamera,
  onDisconnectCamera,
  onSelectDevice,
  onRefreshDevices,
  onAuthorizeCurrentCamera,
  onVerifyWithCloud,
  onTriggerMovementInstruction,
  onNavigateTab,
}: CameraMonitorPanelProps) {
  const t = TRANSLATIONS[language];
  const [zoneInput, setZoneInput] = useState('Front Classroom');

  const consentGranted = Boolean(
    settings?.schoolAuthorized && settings?.parentConsentConfirmed
  );
  const isConnected = cameraStatus === 'connected';
  const activeDeviceLabel =
    availableDevices.find((d) => d.deviceId === selectedDeviceId)?.label ||
    (isConnected ? 'Authorized Classroom Camera' : 'No Active Camera');

  const cameraStatusColor =
    cameraStatus === 'connected'
      ? 'text-emerald-400'
      : cameraStatus === 'permission_denied' || cameraStatus === 'error'
        ? 'text-red-400'
        : cameraStatus === 'requesting_permission'
          ? 'text-sky-400'
          : 'text-slate-400';

  const visionStatusLabel =
    visionStatus === 'ready'
      ? t.visionReady
      : visionStatus === 'loading'
        ? t.visionLoading
        : visionStatus === 'unavailable'
          ? t.visionUnavailable
          : t.visionIdle;

  const visionStatusColor =
    visionStatus === 'ready'
      ? 'text-emerald-400'
      : visionStatus === 'loading'
        ? 'text-sky-400'
        : visionStatus === 'unavailable'
          ? 'text-amber-400'
          : 'text-slate-400';

  return (
    <div className="space-y-6">
      {/* Consent reminder banner if teacher hasn't confirmed school/parent consent yet */}
      {!consentGranted && (
        <div className="bg-[#0b1528] border border-amber-500/40 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-amber-200">
                {t.consentBannerTitle}
              </h3>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                {t.consentBannerDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('privacy')}
            className="min-h-[46px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            {t.navPrivacy}
          </button>
        </div>
      )}

      {/* Main Split: Live Camera Viewport + Observable Activity Readout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Camera Feed Column */}
        <div className="xl:col-span-8 bg-[#0b1528] border border-sky-900/40 rounded-xl overflow-hidden flex flex-col">
          {/* Top Camera Toolbar */}
          <div className="px-5 py-4 border-b border-sky-900/40 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                {t.cameraSectionTitle}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                <span className={`font-medium ${cameraStatusColor}`}>
                  {t.cameraStatuses[cameraStatus]}
                </span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${visionStatusColor}`}>
                  {t.visionStatusLabel}: {visionStatusLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.privacyZeroStorageBadge}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isConnected ? (
                <button
                  type="button"
                  onClick={() => onConnectCamera(selectedDeviceId || undefined)}
                  disabled={!consentGranted || cameraStatus === 'requesting_permission'}
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <Camera className="w-4 h-4" />
                  {t.connectCameraBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onDisconnectCamera}
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <CameraOff className="w-4 h-4" />
                  {t.disconnectCameraBtn}
                </button>
              )}
            </div>
          </div>

          {/* Video + Honest Disconnected Stage */}
          <div className="relative bg-[#040914] aspect-video w-full flex items-center justify-center overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${isConnected ? 'block' : 'hidden'}`}
            />
            <canvas
              ref={overlayCanvasRef}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                isConnected ? 'block' : 'hidden'
              }`}
            />

            {isConnected && (
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="truncate max-w-[320px]">{activeDeviceLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{settings?.classroomLabel || 'Classroom 1'}</span>
                </div>
                <div className="text-xs font-mono-tabular text-sky-300">
                  {visionStatus === 'ready' && liveMetrics
                    ? `${liveMetrics.approximateParticipants} approx. · Motion ${liveMetrics.motionScore}%`
                    : visionStatusLabel}
                </div>
              </div>
            )}

            {!isConnected && (
              <div className="max-w-md px-6 py-8 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#0b1528] border border-sky-900/50 flex items-center justify-center text-sky-400">
                  <CameraOff className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  {t.cameraDisconnectedTitle}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {cameraStatus === 'permission_denied'
                    ? t.cameraDeniedDesc
                    : cameraStatus === 'no_device_found'
                      ? t.cameraNoDeviceDesc
                      : cameraError || t.cameraDisconnectedDesc}
                </p>
                {consentGranted && (
                  <button
                    type="button"
                    onClick={() => onConnectCamera(selectedDeviceId || undefined)}
                    className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4" />
                    {t.connectCameraBtn}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Vision Model Error Notice (Honest unavailability) */}
          {visionStatus === 'unavailable' && (
            <div className="px-5 py-3 bg-amber-950/30 border-t border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {t.visionUnavailable}: {visionError || 'Computer vision weights could not be loaded.'}
              </span>
            </div>
          )}

          {/* Camera Switcher & Multi-Camera Authorization Bar */}
          <div className="px-5 py-4 border-t border-sky-900/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
              <label htmlFor="camera-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
                {t.switchCameraLabel}
              </label>
              <select
                id="camera-select"
                value={selectedDeviceId}
                onChange={(e) => {
                  onSelectDevice(e.target.value);
                  if (isConnected) {
                    onConnectCamera(e.target.value);
                  }
                }}
                className="flex-1 min-w-[180px] max-w-xs min-h-[44px] px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/50 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
              >
                {availableDevices.length === 0 ? (
                  <option value="">Default Classroom Camera</option>
                ) : (
                  availableDevices.map((dev, idx) => (
                    <option key={dev.deviceId || idx} value={dev.deviceId}>
                      {dev.label || `Camera ${idx + 1}`}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={onRefreshDevices}
                title="Refresh connected cameras"
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/50 hover:border-sky-500/60 text-slate-300 text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {isConnected && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={zoneInput}
                  onChange={(e) => setZoneInput(e.target.value)}
                  maxLength={50}
                  placeholder="Zone (e.g. Front Board)"
                  className="min-h-[44px] w-40 px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/50 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => onAuthorizeCurrentCamera(zoneInput || 'Classroom Zone')}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addAuthorizedCameraBtn}
                </button>
              </div>
            )}
          </div>

          {/* Saved Authorized Cameras Quick Switch Strip */}
          {authorizedCameras.length > 0 && (
            <div className="px-5 py-3 border-t border-sky-900/30 bg-[#081021] flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 mr-2">{t.authorizedCamerasTitle}:</span>
              {authorizedCameras.map((cam) => {
                const isSelected = cam.deviceId === selectedDeviceId && isConnected;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      onSelectDevice(cam.deviceId);
                      if (consentGranted) onConnectCamera(cam.deviceId);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'bg-[#0b1528] border border-sky-900/50 text-slate-200 hover:border-sky-500/60'
                    }`}
                  >
                    {cam.zoneName} · {cam.label.slice(0, 22)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Real-Time Observable Classroom Activity Column */}
        <div className="xl:col-span-4 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-sky-900/40">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  {t.navLiveMonitor}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{t.localProcessingNote}</p>
              </div>
              <Eye className="w-5 h-5 text-sky-400 shrink-0" />
            </div>

            {/* Primary Participant Estimate */}
            <div className="py-3 border-b border-sky-900/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-slate-300">
                <Users className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{t.participantsApproxLabel}</span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold font-mono-tabular text-sky-300 block leading-none">
                  {isConnected && visionStatus === 'ready' && liveMetrics
                    ? liveMetrics.approximateParticipants
                    : recordedStats.peakParticipants > 0
                      ? recordedStats.peakParticipants
                      : '—'}
                </span>
                {recordedStats.peakParticipants > 0 && (
                  <span className="text-[11px] font-mono-tabular text-slate-400">
                    {t.recordedLabel}: {recordedStats.peakParticipants}
                  </span>
                )}
              </div>
            </div>

            {/* Retained Motion Activity Row (never resets to 0 once recorded) */}
            <div className="py-3 border-b border-sky-900/30 flex items-center justify-between gap-2 text-sm">
              <div>
                <span className="text-slate-200 font-medium block">
                  {t.motionEventsLabel}
                </span>
                <span className="text-[11px] text-slate-400 font-mono-tabular">
                  {t.peakMotionLabel}: {recordedStats.peakMotionScore}%
                  {recordedStats.lastMotionAt
                    ? ` · ${new Date(recordedStats.lastMotionAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}`
                    : ''}
                </span>
              </div>
              <span className="font-mono-tabular font-bold text-base text-sky-300">
                {recordedStats.motionEvents}
              </span>
            </div>

            {/* Activity Matrix (clean rows with hairline dividers, no nested cards) */}
            <div className="divide-y divide-sky-900/30 text-sm">
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.seatedParticipatingLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span className="font-semibold text-emerald-400">
                    {isConnected && liveMetrics ? liveMetrics.seatedParticipating : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.seatedEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300 inline-flex items-center gap-1.5">
                  <Hand className="w-3.5 h-3.5 text-sky-400" />
                  {t.handsRaisedLabel}
                </span>
                <span className="font-mono-tabular text-right">
                  <span className="font-semibold text-sky-300">
                    {isConnected && liveMetrics ? liveMetrics.handsRaisedCount : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.handRaisedEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.standingMovingLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span className="font-semibold text-slate-200">
                    {isConnected && liveMetrics ? liveMetrics.standingOrMovingCount : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.standingMovingEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.distractedLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span className="font-semibold text-amber-300">
                    {isConnected && liveMetrics ? liveMetrics.appearingDistractedCount : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.distractedEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.groupActivityLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span className="font-medium text-slate-200">
                    {isConnected && liveMetrics
                      ? liveMetrics.groupActivityDetected
                        ? t.yes
                        : t.no
                      : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.groupActivityEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.crowdingMotionLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span
                    className={`font-medium ${
                      isConnected && liveMetrics?.crowdingOrUnusualMotion
                        ? 'text-amber-400'
                        : 'text-slate-200'
                    }`}
                  >
                    {isConnected && liveMetrics
                      ? liveMetrics.crowdingOrUnusualMotion
                        ? t.yes
                        : t.no
                      : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.crowdingEvents})
                  </span>
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <span className="text-slate-300">{t.safetyConcernLabel}</span>
                <span className="font-mono-tabular text-right">
                  <span
                    className={`font-medium ${
                      isConnected && liveMetrics?.possibleSafetyConcern
                        ? 'text-red-400'
                        : 'text-slate-200'
                    }`}
                  >
                    {isConnected && liveMetrics
                      ? liveMetrics.possibleSafetyConcern
                        ? t.yes
                        : t.no
                      : '—'}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    ({t.recordedLabel}: {recordedStats.safetyEvents})
                  </span>
                </span>
              </div>
            </div>

            {/* AI Movement-Based Voice Guidance */}
            <div className="pt-2 space-y-2.5 border-t border-sky-900/30">
              {isConnected && liveMetrics && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/40 font-mono-tabular">
                  <span className="text-slate-400">
                    {language === 'gu'
                      ? 'બહુમતી સ્થિતિ'
                      : language === 'hi'
                        ? 'बहुमत स्थिति'
                        : 'Majority Status'}
                  </span>
                  <span className="text-sky-300 font-semibold">
                    {liveMetrics.majorityRatio}% · {liveMetrics.consensusConfidence}%{' '}
                    {language === 'gu'
                      ? 'ચોકસાઈ'
                      : language === 'hi'
                        ? 'सटीकता'
                        : 'stable'}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onTriggerMovementInstruction}
                disabled={!isConnected || !liveMetrics || generatingInstruction}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold transition-colors"
              >
                <Volume2 className="w-4 h-4" />
                {generatingInstruction
                  ? 'Preparing AI Guidance...'
                  : language === 'gu'
                    ? 'હલનચલન મુજબ AI સૂચના બોલો'
                    : language === 'hi'
                      ? 'हलचल के अनुसार AI सूचना बोलें'
                      : 'Speak AI Movement Guidance'}
              </button>

              {lastAiInstruction && (
                <div className="p-3.5 rounded-lg bg-[#060d1a] border border-sky-800/50 space-y-1 text-xs">
                  <p className="text-sky-300 font-semibold leading-snug">
                    “{lastAiInstruction.instructionText}”
                  </p>
                  <p className="text-slate-400 font-mono-tabular">
                    {lastAiInstruction.movementSummary} ·{' '}
                    {new Date(lastAiInstruction.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </p>
                </div>
              )}
            </div>

            {/* Opt-in Cloud Scene Verification */}
            <div className="pt-2 space-y-3">
              {settings?.cloudVerificationEnabled ? (
                <button
                  type="button"
                  onClick={onVerifyWithCloud}
                  disabled={!isConnected || cloudVerifying}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 border border-sky-500/40 text-sky-200 text-sm font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {cloudVerifying ? 'Analyzing Frame...' : t.verifyWithCloudBtn}
                </button>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  {t.cloudVerifyDisabledNote}
                </p>
              )}

              {cloudError && (
                <p className="text-xs text-red-400 leading-relaxed">{cloudError}</p>
              )}

              {cloudVerificationResult && (
                <div className="p-3.5 rounded-lg bg-[#060d1a] border border-sky-800/50 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{cloudVerificationResult.observationSummary}</span>
                  </div>
                  <p className="text-slate-400">{cloudVerificationResult.suggestedAction}</p>
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-400 pt-3 border-t border-sky-900/30 leading-relaxed">
            {t.teacherVerifyDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}
