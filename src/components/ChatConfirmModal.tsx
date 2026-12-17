import { AlertTriangle, Check, MessageSquare, Plus, Trash2, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { GoogleChatPendingAction, Language } from '../types/classroom';

interface ChatConfirmModalProps {
  language: Language;
  action: GoogleChatPendingAction | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ChatConfirmModal({
  language,
  action,
  busy,
  onCancel,
  onConfirm,
}: ChatConfirmModalProps) {
  if (!action) return null;
  const t = TRANSLATIONS[language];

  const isDelete = action.kind === 'delete_message';
  const isCreate = action.kind === 'create_space';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-confirm-title"
    >
      <div className="w-full max-w-lg bg-[#0b1528] border border-sky-900/60 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-sky-900/40">
          <div className="flex items-center gap-2.5">
            {isDelete ? (
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            ) : isCreate ? (
              <Plus className="w-5 h-5 text-sky-400 shrink-0" />
            ) : (
              <MessageSquare className="w-5 h-5 text-sky-400 shrink-0" />
            )}
            <h3 id="chat-confirm-title" className="text-base font-semibold text-slate-100">
              {action.title}
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label={t.chatConfirmCancel}
            className="w-8 h-8 rounded-lg bg-[#060d1a] hover:bg-slate-800 text-slate-300 inline-flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{action.description}</p>

        {action.kind === 'send_message' && (
          <div className="space-y-3 p-3.5 rounded-lg bg-[#060d1a] border border-sky-900/40">
            <div className="text-xs text-slate-400">
              Space: <span className="text-sky-300 font-semibold">{action.spaceDisplayName}</span>
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
              {action.text}
            </p>
            {action.snapshot && (
              <div className="pt-2 border-t border-sky-900/30 flex items-center gap-3">
                <img
                  src={action.snapshot.dataUrl}
                  alt={action.snapshot.summary}
                  referrerPolicy="no-referrer"
                  className="w-20 h-14 object-cover rounded border border-sky-900/40 shrink-0"
                />
                <div className="min-w-0 text-xs text-slate-400">
                  <p className="text-slate-200 font-medium truncate">{action.snapshot.fileName}</p>
                  <p className="truncate">{action.snapshot.summary}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {action.kind === 'create_space' && (
          <div className="p-3.5 rounded-lg bg-[#060d1a] border border-sky-900/40 text-xs text-slate-200">
            New Space Display Name: <span className="font-semibold text-sky-300">{action.displayName}</span>
          </div>
        )}

        {action.kind === 'delete_message' && (
          <div className="p-3.5 rounded-lg bg-red-950/25 border border-red-500/30 space-y-1.5 text-xs">
            <div className="text-slate-400">
              Space: <span className="text-slate-200 font-medium">{action.spaceDisplayName}</span>
            </div>
            <p className="text-red-200 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
              {action.messagePreview || '(Message with attachment)'}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#060d1a] hover:bg-slate-800 border border-sky-900/50 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
          >
            {t.chatConfirmCancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 ${
              isDelete
                ? 'bg-red-500 hover:bg-red-400 text-white'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {isDelete ? <Trash2 className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
            {busy ? 'Working...' : t.chatConfirmProceed}
          </button>
        </div>
      </div>
    </div>
  );
}
