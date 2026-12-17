import { useState } from 'react';
import { CheckCircle2, Megaphone, Square, Volume2, VolumeX } from 'lucide-react';
import { ANNOUNCEMENT_PRESETS, TRANSLATIONS } from '../i18n/translations';
import { stopActiveAnnouncementAudio } from '../services/voiceService';
import type { AnnouncementLog, ClassroomSettings, Language } from '../types/classroom';

interface VoiceAssistantPanelProps {
  language: Language;
  settings: ClassroomSettings | null;
  logs: AnnouncementLog[];
  speakingText: string | null;
  voiceError: string;
  preferBrowserSpeech: boolean;
  onTogglePreferBrowserSpeech: (val: boolean) => void;
  onUpdateSettings: (
    updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
  ) => void;
  onApproveAndSpeak: (text: string, announcementLang: Language) => void;
}

export function VoiceAssistantPanel({
  language,
  settings,
  logs,
  speakingText,
  voiceError,
  preferBrowserSpeech,
  onTogglePreferBrowserSpeech,
  onUpdateSettings,
  onApproveAndSpeak,
}: VoiceAssistantPanelProps) {
  const t = TRANSLATIONS[language];
  const [customText, setCustomText] = useState('');
  const [announcementLang, setAnnouncementLang] = useState<Language>('gu');

  const voiceEnabled = Boolean(settings?.voiceAnnouncementsEnabled);

  const formatTimestamp = (ts?: { seconds: number } | null) => {
    if (!ts?.seconds) return 'Just now';
    return new Date(ts.seconds * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Gujarati Voice Controls */}
      <div className="xl:col-span-8 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-900/40">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                {t.voiceAssistantTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">{t.voiceRequireApprovalNote}</p>
            </div>
          </div>

          {/* Explicit Classroom Voice & Auto-On-Motion Switches */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#060d1a] border border-sky-900/50 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                {t.voiceEnableToggle}
              </span>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) =>
                  onUpdateSettings({ voiceAnnouncementsEnabled: e.target.checked })
                }
                className="w-5 h-5 accent-sky-500 rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#060d1a] border border-sky-900/50 cursor-pointer">
              <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                {t.autoVoiceLabel}
              </span>
              <input
                type="checkbox"
                checked={Boolean(
                  voiceEnabled && settings?.autoVoiceOnMotionEnabled
                )}
                onChange={(e) =>
                  onUpdateSettings({
                    autoVoiceOnMotionEnabled: e.target.checked,
                    ...(e.target.checked ? { voiceAnnouncementsEnabled: true } : {}),
                  })
                }
                className="w-5 h-5 accent-sky-500 rounded cursor-pointer"
              />
            </label>
          </div>
        </div>

        {!voiceEnabled && (
          <div className="p-4 rounded-lg bg-amber-950/30 border border-amber-500/30 flex items-center gap-3 text-sm text-amber-200">
            <VolumeX className="w-5 h-5 text-amber-400 shrink-0" />
            <span>{t.voiceDisabledWarning}</span>
          </div>
        )}

        {/* Language Target Selector + Playback Engine Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#060d1a] rounded-lg border border-sky-900/40">
            {(
              [
                { id: 'gu', label: 'ગુજરાતી (Gujarati)' },
                { id: 'hi', label: 'हिन्दी (Hindi)' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnnouncementLang(opt.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  announcementLang === opt.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={preferBrowserSpeech}
                onChange={(e) => onTogglePreferBrowserSpeech(e.target.checked)}
                className="w-4 h-4 accent-sky-500 rounded"
              />
              <span>{t.browserSpeechFallbackLabel}</span>
            </label>

            {speakingText && (
              <button
                type="button"
                onClick={stopActiveAnnouncementAudio}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-semibold"
              >
                <Square className="w-3.5 h-3.5" />
                Stop Audio
              </button>
            )}
          </div>
        </div>

        {/* Preset Smartboard Announcement Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ANNOUNCEMENT_PRESETS.map((preset) => {
            const targetText = preset[announcementLang];
            const isSpeakingThis = speakingText === targetText;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!voiceEnabled || Boolean(speakingText)}
                onClick={() => onApproveAndSpeak(targetText, announcementLang)}
                className="min-h-[76px] p-4 rounded-xl bg-[#060d1a] hover:bg-[#0f1d35] disabled:opacity-45 border border-sky-900/50 hover:border-sky-400/70 text-left flex items-center justify-between gap-3 transition-colors"
              >
                <div className="space-y-1">
                  <p className="text-base font-semibold text-slate-100 leading-snug">
                    {targetText}
                  </p>
                  {announcementLang !== 'gu' && (
                    <p className="text-xs text-slate-400">{preset.gu}</p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/15 text-sky-300 text-xs font-semibold whitespace-nowrap shrink-0">
                  <Megaphone className="w-4 h-4" />
                  {isSpeakingThis ? 'Speaking...' : t.speakNowBtn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Teacher-Approved Announcement */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!customText.trim() || !voiceEnabled) return;
            onApproveAndSpeak(customText.trim(), announcementLang);
            setCustomText('');
          }}
          className="pt-4 border-t border-sky-900/40 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            maxLength={280}
            placeholder={t.customAnnouncementPlaceholder}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-lg bg-[#060d1a] border border-sky-900/50 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!voiceEnabled || !customText.trim() || Boolean(speakingText)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" />
            {t.approveAndSpeakBtn}
          </button>
        </form>

        {voiceError && (
          <p className="text-xs text-amber-300 leading-relaxed">{voiceError}</p>
        )}
      </div>

      {/* Approved Announcement History */}
      <div className="xl:col-span-4 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
        <h3 className="text-base font-semibold text-slate-100 pb-3 border-b border-sky-900/40">
          {t.recentAnnouncementsTitle}
        </h3>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            No announcements broadcast yet.
          </p>
        ) : (
          <div className="divide-y divide-sky-900/30">
            {logs.map((log) => (
              <div key={log.id} className="py-3 space-y-1">
                <p className="text-sm text-slate-100 leading-snug">{log.messageText}</p>
                <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                  <span>{formatTimestamp(log.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{log.language.toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {log.deliveryMethod === 'gemini_tts' ? 'Neural Voice' : 'Browser Voice'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
