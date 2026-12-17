import { BarChart3, CheckCircle2, Hand, Megaphone, Users } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { getTodayDateKey } from '../services/classroomFirestore';
import type { DailySummary, Language } from '../types/classroom';

interface DailySummaryPanelProps {
  language: Language;
  summary: DailySummary | null;
}

export function DailySummaryPanel({ language, summary }: DailySummaryPanelProps) {
  const t = TRANSLATIONS[language];

  const totalObs = summary?.totalObservations ?? 0;
  const rows = [
    {
      label: t.seatedParticipatingLabel,
      count: summary?.seatedParticipatingCount ?? 0,
      color: 'bg-emerald-500',
    },
    {
      label: t.handsRaisedLabel,
      count: summary?.handRaisedEvents ?? 0,
      color: 'bg-sky-400',
    },
    {
      label: t.standingMovingLabel,
      count: summary?.standingMovingEvents ?? 0,
      color: 'bg-amber-400',
    },
    {
      label: t.groupActivityLabel,
      count: summary?.groupActivityEvents ?? 0,
      color: 'bg-indigo-400',
    },
    {
      label: t.crowdingMotionLabel,
      count: summary?.attentionCheckEvents ?? 0,
      color: 'bg-orange-400',
    },
    {
      label: t.safetyConcernLabel,
      count: summary?.safetyCheckEvents ?? 0,
      color: 'bg-red-400',
    },
  ];

  const maxCount = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="space-y-6">
      {/* Top 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{t.totalObservationsLabel}</span>
            <BarChart3 className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-3xl font-bold font-mono-tabular text-slate-100">{totalObs}</p>
        </div>

        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{t.peakParticipantsLabel}</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-3xl font-bold font-mono-tabular text-sky-300">
            {summary?.peakApproximateParticipants ?? 0}
          </p>
        </div>

        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{t.verifiedAlertsStatLabel}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold font-mono-tabular text-emerald-400">
            {summary?.verifiedAlertsCount ?? 0}
          </p>
        </div>

        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{t.announcementsStatLabel}</span>
            <Megaphone className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-3xl font-bold font-mono-tabular text-slate-100">
            {summary?.announcementsDelivered ?? 0}
          </p>
        </div>
      </div>

      {/* Activity Breakdown */}
      <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-sky-900/40">
          <div className="flex items-center gap-2.5">
            <Hand className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-semibold text-slate-100">{t.dailySummaryTitle}</h2>
          </div>
          <span className="text-xs font-mono-tabular text-slate-400">
            {summary?.dateKey || getTodayDateKey()} ·{' '}
            {summary?.classroomLabel || 'Classroom 1'}
          </span>
        </div>

        <div className="space-y-4">
          {rows.map((row) => {
            const pct = Math.round((row.count / maxCount) * 100);
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-200">{row.label}</span>
                  <span className="font-mono-tabular text-slate-300 font-semibold">
                    {row.count}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#060d1a] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all duration-300`}
                    style={{ width: `${row.count === 0 ? 0 : Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
