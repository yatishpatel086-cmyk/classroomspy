import { Camera, Download, Trash2, Volume2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { ClassroomSettings, Language, MotionSnapshot } from '../types/classroom';

interface MotionSnapshotsPanelProps {
  language: Language;
  isCameraConnected: boolean;
  settings: ClassroomSettings | null;
  snapshots: MotionSnapshot[];
  onUpdateSettings: (
    updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  onCaptureNow: () => void;
  onRemoveSnapshot: (id: string) => void;
}

export function MotionSnapshotsPanel({
  language,
  isCameraConnected,
  settings,
  snapshots,
  onUpdateSettings,
  onCaptureNow,
  onRemoveSnapshot,
}: MotionSnapshotsPanelProps) {
  const t = TRANSLATIONS[language];

  return (
    <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-900/40">
        <div className="flex items-center gap-2.5">
          <Camera className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {t.snapshotsSectionTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.localProcessingNote}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isCameraConnected}
          onClick={onCaptureNow}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-45 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Camera className="w-4 h-4" />
          Capture Snapshot Now
        </button>
      </div>

      {/* Motion Capture & Download Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
          <span className="text-sm text-slate-200">{t.autoSnapshotLabel}</span>
          <input
            type="checkbox"
            checked={Boolean(settings?.autoSnapshotOnMotion)}
            onChange={(e) =>
              void onUpdateSettings({ autoSnapshotOnMotion: e.target.checked })
            }
            className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
          <span className="text-sm text-slate-200">{t.autoDownloadLabel}</span>
          <input
            type="checkbox"
            checked={Boolean(settings?.autoDownloadSnapshot)}
            onChange={(e) =>
              void onUpdateSettings({ autoDownloadSnapshot: e.target.checked })
            }
            className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
          <span className="text-sm text-slate-200 inline-flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
            {t.autoVoiceLabel}
          </span>
          <input
            type="checkbox"
            checked={Boolean(
              settings?.voiceAnnouncementsEnabled && settings?.autoVoiceOnMotionEnabled
            )}
            onChange={(e) =>
              void onUpdateSettings({
                autoVoiceOnMotionEnabled: e.target.checked,
                ...(e.target.checked ? { voiceAnnouncementsEnabled: true } : {}),
              })
            }
            className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
          />
        </label>
      </div>

      {/* Captured Photos Gallery (Download Only) */}
      {snapshots.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400 border-t border-sky-900/30">
          {t.snapshotsEmpty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-2 border-t border-sky-900/30">
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              className="bg-[#060d1a] border border-sky-900/40 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative bg-black">
                <img
                  src={snap.dataUrl}
                  alt={snap.summary}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => onRemoveSnapshot(snap.id)}
                  aria-label="Delete local snapshot"
                  className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-black/70 hover:bg-red-600/80 text-slate-200 inline-flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-100">{snap.summary}</p>
                  <p className="text-[11px] font-mono-tabular text-slate-400">
                    {new Date(snap.capturedAt).toLocaleTimeString()} · Motion {snap.motionScore}% ·{' '}
                    {snap.approximateParticipants} approx. · Moving {snap.standingOrMovingCount} · Hands{' '}
                    {snap.handsRaisedCount}
                  </p>
                  {snap.aiInstructionText && (
                    <p className="text-[11px] text-sky-300 leading-snug">
                      “{snap.aiInstructionText}”
                    </p>
                  )}
                </div>

                <div className="pt-1">
                  <a
                    href={snap.dataUrl}
                    download={snap.fileName}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadPhotoBtn}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
