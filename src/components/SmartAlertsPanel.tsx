import { useState } from 'react';
import { AlertTriangle, Bell, Check, SlidersHorizontal, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  AlertSensitivity,
  ClassroomAlert,
  ClassroomSettings,
  Language,
} from '../types/classroom';

interface SmartAlertsPanelProps {
  language: Language;
  alerts: ClassroomAlert[];
  settings: ClassroomSettings | null;
  onVerifyAlert: (alertId: string, status: 'verified' | 'dismissed', note: string) => void;
  onUpdateSettings: (
    updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
  ) => void;
}

export function SmartAlertsPanel({
  language,
  alerts,
  settings,
  onVerifyAlert,
  onUpdateSettings,
}: SmartAlertsPanelProps) {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | 'pending_verification' | 'verified'>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const filteredAlerts = alerts.filter((a) =>
    filter === 'all' ? true : a.verificationStatus === filter
  );

  const pendingCount = alerts.filter((a) => a.verificationStatus === 'pending_verification').length;

  const formatTimestamp = (ts?: { seconds: number } | null) => {
    if (!ts?.seconds) return 'Just now';
    return new Date(ts.seconds * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Alerts Feed */}
      <div className="xl:col-span-8 bg-[#0b1528] border border-sky-900/40 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-sky-900/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-semibold text-slate-100">{t.alertsTitle}</h2>
            <span className="text-xs font-mono-tabular text-amber-300">
              · {pendingCount} {t.pendingVerification}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#060d1a] rounded-lg border border-sky-900/40">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All ({alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending_verification')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === 'pending_verification'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.pendingVerification} ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('verified')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === 'verified'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.verifiedStatus}
            </button>
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">{t.alertsEmpty}</div>
        ) : (
          <div className="divide-y divide-sky-900/30">
            {filteredAlerts.map((alert) => {
              const isPending = alert.verificationStatus === 'pending_verification';
              const statusColor =
                alert.verificationStatus === 'verified'
                  ? 'text-emerald-400'
                  : alert.verificationStatus === 'dismissed'
                    ? 'text-slate-400'
                    : 'text-amber-300';
              const severityText =
                alert.severity === 'urgent'
                  ? 'text-red-400'
                  : alert.severity === 'attention'
                    ? 'text-amber-300'
                    : 'text-sky-300';

              return (
                <div key={alert.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold inline-flex items-center gap-1 ${severityText}`}>
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {t.alertMessages[alert.alertType] || alert.summary}
                        </span>
                      </div>
                      <p className="text-sm text-slate-200">{alert.summary}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                        <span>{formatTimestamp(alert.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{alert.cameraLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{alert.approximateParticipants} approx.</span>
                        <span aria-hidden="true">·</span>
                        <span>{Math.round(alert.confidence * 100)}% conf.</span>
                      </div>
                    </div>

                    <span className={`text-xs font-semibold whitespace-nowrap ${statusColor}`}>
                      {alert.verificationStatus === 'verified'
                        ? t.verifiedStatus
                        : alert.verificationStatus === 'dismissed'
                          ? t.dismissedStatus
                          : t.pendingVerification}
                    </span>
                  </div>

                  {isPending ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={notesById[alert.id] || ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [alert.id]: e.target.value }))
                        }
                        maxLength={250}
                        placeholder="Optional teacher note..."
                        className="flex-1 min-w-[180px] min-h-[44px] px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/50 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onVerifyAlert(alert.id, 'verified', notesById[alert.id] || '')
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        {t.verifyBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onVerifyAlert(alert.id, 'dismissed', notesById[alert.id] || '')
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <X className="w-4 h-4" />
                        {t.dismissBtn}
                      </button>
                    </div>
                  ) : (
                    alert.teacherNote && (
                      <p className="text-xs text-slate-400">Note: {alert.teacherNote}</p>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Alert Sensitivity & Toggle Settings */}
      <div className="xl:col-span-4 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-sky-900/40">
          <SlidersHorizontal className="w-5 h-5 text-sky-400" />
          <h3 className="text-base font-semibold text-slate-100">{t.sensitivityLabel}</h3>
        </div>

        <div className="grid grid-cols-3 gap-2 p-1 bg-[#060d1a] rounded-lg border border-sky-900/40">
          {(['low', 'medium', 'high'] as AlertSensitivity[]).map((level) => {
            const active = (settings?.alertSensitivity || 'medium') === level;
            const label =
              level === 'low'
                ? t.sensitivityLow
                : level === 'medium'
                  ? t.sensitivityMedium
                  : t.sensitivityHigh;
            return (
              <button
                key={level}
                type="button"
                onClick={() => onUpdateSettings({ alertSensitivity: level })}
                className={`min-h-[44px] rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 pt-2">
          <h4 className="text-sm font-semibold text-slate-200">{t.alertTogglesTitle}</h4>
          {[
            {
              key: 'alertNoisy' as const,
              label: t.alertMessages.noisy,
              value: settings?.alertNoisy ?? true,
            },
            {
              key: 'alertMovingAround' as const,
              label: t.alertMessages.movingAround,
              value: settings?.alertMovingAround ?? true,
            },
            {
              key: 'alertNeedsAttention' as const,
              label: t.alertMessages.needsAttention,
              value: settings?.alertNeedsAttention ?? true,
            },
            {
              key: 'alertHandRaised' as const,
              label: t.alertMessages.handRaised,
              value: settings?.alertHandRaised ?? true,
            },
            {
              key: 'alertSafetyConcern' as const,
              label: t.alertMessages.safetyConcern,
              value: settings?.alertSafetyConcern ?? true,
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 py-2 border-b border-sky-900/25 cursor-pointer"
            >
              <span className="text-xs text-slate-300 leading-relaxed">{item.label}</span>
              <input
                type="checkbox"
                checked={item.value}
                onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                className="mt-0.5 w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
