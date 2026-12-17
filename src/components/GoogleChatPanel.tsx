import { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { GOOGLE_CHAT_CONSOLE_URL } from '../services/googleChatService';
import type {
  GoogleChatMember,
  GoogleChatMessage,
  GoogleChatPendingAction,
  GoogleChatSpace,
  Language,
} from '../types/classroom';

interface GoogleChatPanelProps {
  language: Language;
  chatToken: string | null;
  chatAccountEmail: string | null;
  connectingChat: boolean;
  spaces: GoogleChatSpace[];
  loadingSpaces: boolean;
  selectedSpaceName: string;
  messages: GoogleChatMessage[];
  memberships: GoogleChatMember[];
  loadingMessages: boolean;
  chatError: {
    message: string;
    code?: string;
    consoleUrl?: string;
  } | null;
  chatNotice: string;
  onConnectGoogleChat: () => void;
  onDisconnectGoogleChat: () => void;
  onRefreshSpaces: () => void;
  onSelectSpace: (spaceName: string) => void;
  onRefreshMessages: () => void;
  onReactToMessage: (messageName: string, unicode: string) => void;
  onRequestAction: (action: GoogleChatPendingAction) => void;
}

export function GoogleChatPanel({
  language,
  chatToken,
  chatAccountEmail,
  connectingChat,
  spaces,
  loadingSpaces,
  selectedSpaceName,
  messages,
  memberships,
  loadingMessages,
  chatError,
  chatNotice,
  onConnectGoogleChat,
  onDisconnectGoogleChat,
  onRefreshSpaces,
  onSelectSpace,
  onRefreshMessages,
  onReactToMessage,
  onRequestAction,
}: GoogleChatPanelProps) {
  const t = TRANSLATIONS[language];
  const [spaceSearch, setSpaceSearch] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [composeText, setComposeText] = useState('');

  const selectedSpace = spaces.find((s) => s.name === selectedSpaceName) || null;
  const selectedSpaceDisplay =
    selectedSpace?.displayName || selectedSpace?.name || 'Selected Space';

  const filteredSpaces = spaces.filter((s) => {
    if (!spaceSearch.trim()) return true;
    const q = spaceSearch.trim().toLowerCase();
    return (
      (s.displayName || '').toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q)
    );
  });

  const formatMsgTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  // Signed-out / Disconnected Gate (Mandatory: no fake spaces/messages)
  if (!chatToken) {
    return (
      <div className="max-w-4xl mx-auto bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3 pb-4 border-b border-sky-900/40">
          <MessageSquare className="w-6 h-6 text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-100">{t.chatConnectTitle}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{t.chatConnectDesc}</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#060d1a] border border-sky-900/40 space-y-3">
          <h3 className="text-sm font-semibold text-sky-300">{t.chatPrereqTitle}</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300 list-disc pl-5 leading-relaxed">
            <li>{t.chatPrereqWorkspace}</li>
            <li>{t.chatPrereqConsole}</li>
          </ul>
          <div className="pt-1">
            <a
              href={GOOGLE_CHAT_CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 underline underline-offset-2"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t.chatOpenConsoleBtn}
            </a>
          </div>
        </div>

        {chatError && (
          <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/40 space-y-2 text-xs text-red-200">
            <div className="flex items-center gap-2 font-semibold text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{chatError.message}</span>
            </div>
          </div>
        )}

        <div className="pt-1 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={connectingChat}
            onClick={onConnectGoogleChat}
            className="gsi-material-button inline-flex items-center justify-center rounded-md bg-white hover:bg-slate-100 disabled:opacity-60 text-[#1f1f1f] border border-[#747775] px-4 min-h-[44px] text-sm font-medium transition-colors cursor-pointer"
          >
            <div className="gsi-material-button-content-wrapper flex items-center gap-3">
              <div className="gsi-material-button-icon w-5 h-5 shrink-0">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents whitespace-nowrap">
                {connectingChat ? 'Connecting...' : 'Sign in with Google'}
              </span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  const handleQueueCreateSpace = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSpaceName.trim();
    if (clean.length < 2) return;
    onRequestAction({
      kind: 'create_space',
      displayName: clean,
      title: t.chatCreateSpaceBtn,
      description: `Create a new Google Chat space named "${clean}" in your Workspace account?`,
    });
    setNewSpaceName('');
  };

  const handleQueueCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = composeText.trim();
    if (!clean || !selectedSpaceName) return;
    onRequestAction({
      kind: 'send_message',
      spaceName: selectedSpaceName,
      spaceDisplayName: selectedSpaceDisplay,
      text: clean,
      title: t.chatSendBtn,
      description: `Post this message to Google Chat space "${selectedSpaceDisplay}"?`,
    });
    setComposeText('');
  };

  return (
    <div className="space-y-4">
      {/* Error / Console Setup Banner */}
      {chatError && (
        <div className="p-4 rounded-xl bg-red-950/35 border border-red-500/40 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                {chatError.code === 'CHAT_APP_NOT_CONFIGURED' && (
                  <p className="font-semibold text-red-100">{t.chatAppNotConfiguredTitle}</p>
                )}
                <p className="text-xs leading-relaxed break-words">{chatError.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={chatError.consoleUrl || GOOGLE_CHAT_CONSOLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b1528] hover:bg-slate-800 border border-sky-900/50 text-xs font-semibold text-sky-300 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t.chatOpenConsoleBtn}
              </a>
              <button
                type="button"
                onClick={onConnectGoogleChat}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
              >
                {t.chatReconnectBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {chatNotice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-xs text-emerald-200">
          {chatNotice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Spaces */}
        <div className="xl:col-span-4 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-sky-900/40">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-100 truncate">
                {t.chatSpacesTitle}
              </h2>
              {chatAccountEmail && (
                <p className="text-xs text-slate-400 truncate">{chatAccountEmail}</p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={loadingSpaces}
                onClick={onRefreshSpaces}
                aria-label={t.chatRefreshBtn}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#060d1a] hover:bg-slate-800 border border-sky-900/40 text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSpaces ? 'animate-spin' : ''}`} />
                {t.chatRefreshBtn}
              </button>
              <button
                type="button"
                onClick={onDisconnectGoogleChat}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#060d1a] hover:bg-slate-800 border border-sky-900/40 text-xs font-semibold text-slate-300 inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.chatDisconnectBtn}
              </button>
            </div>
          </div>

          {/* Search spaces */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={spaceSearch}
              onChange={(e) => setSpaceSearch(e.target.value)}
              placeholder={t.chatSearchSpacesPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/40 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Create space form */}
          <form onSubmit={handleQueueCreateSpace} className="flex items-center gap-2">
            <input
              type="text"
              value={newSpaceName}
              onChange={(e) => setNewSpaceName(e.target.value)}
              maxLength={128}
              placeholder={t.chatNewSpacePlaceholder}
              className="flex-1 min-w-0 min-h-[40px] px-3 py-2 rounded-lg bg-[#060d1a] border border-sky-900/40 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={newSpaceName.trim().length < 2}
              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-45 border border-sky-500/40 text-sky-300 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.chatCreateSpaceBtn}
            </button>
          </form>

          {/* Spaces list */}
          {loadingSpaces ? (
            <div className="space-y-2 pt-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-lg bg-[#060d1a] border border-sky-900/30 animate-pulse"
                />
              ))}
            </div>
          ) : filteredSpaces.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center leading-relaxed">
              {t.chatSpacesEmpty}
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredSpaces.map((space) => {
                const active = space.name === selectedSpaceName;
                const count = space.membershipCount?.joinedDirectHumanUserCount;
                return (
                  <button
                    key={space.name}
                    type="button"
                    onClick={() => onSelectSpace(space.name)}
                    className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-sky-500/15 border-sky-400/60 text-sky-100'
                        : 'bg-[#060d1a] border-sky-900/30 text-slate-200 hover:border-sky-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {space.displayName || space.name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono-tabular truncate">
                        {space.spaceType || space.type || 'SPACE'}
                        {typeof count === 'number' ? ` · ${count} members` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Main Area: Messages & Classroom Share Controls */}
        <div className="xl:col-span-8 bg-[#0b1528] border border-sky-900/40 rounded-xl p-5 space-y-4">
          {!selectedSpaceName ? (
            <div className="py-16 text-center text-sm text-slate-400">
              {t.chatSelectSpacePrompt}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-900/40">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-100 truncate">
                    {selectedSpaceDisplay}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono-tabular inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                    {memberships.length} members
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loadingMessages}
                  onClick={onRefreshMessages}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#060d1a] hover:bg-slate-800 border border-sky-900/40 text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
                  {t.chatRefreshBtn}
                </button>
              </div>

              {/* Messages Feed */}
              <div className="rounded-lg bg-[#060d1a] border border-sky-900/35 p-4 space-y-3 min-h-[280px] max-h-[420px] overflow-y-auto">
                {loadingMessages ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-16 rounded-lg bg-[#0b1528] border border-sky-900/30 animate-pulse"
                      />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400">
                    {t.chatMessagesEmpty}
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.name}
                      className="p-3.5 rounded-lg bg-[#0b1528] border border-sky-900/35 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs min-w-0">
                          <span className="font-semibold text-sky-300 truncate">
                            {msg.sender?.displayName || msg.sender?.name || 'Workspace User'}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono-tabular text-slate-400 whitespace-nowrap">
                            {formatMsgTime(msg.createTime)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onRequestAction({
                              kind: 'delete_message',
                              spaceName: selectedSpaceName,
                              spaceDisplayName: selectedSpaceDisplay,
                              messageName: msg.name,
                              messagePreview: msg.text || '',
                              title: 'Delete Google Chat Message',
                              description:
                                'Are you sure you want to delete this message from Google Chat? This action cannot be undone.',
                            })
                          }
                          aria-label="Delete message"
                          className="w-7 h-7 rounded bg-[#060d1a] hover:bg-red-600/80 text-slate-400 hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {msg.text && (
                        <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                          {msg.text}
                        </p>
                      )}

                      {msg.attachment && msg.attachment.length > 0 && (
                        <div className="text-xs text-sky-300 font-mono-tabular">
                          Attachment: {msg.attachment.map((a) => a.contentName || 'file').join(', ')}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {msg.emojiReactionSummaries?.map((r, idx) => (
                          <span
                            key={`${r.emoji?.unicode || idx}`}
                            className="text-xs text-slate-300 font-mono-tabular mr-2"
                          >
                            {r.emoji?.unicode} {r.reactionCount}
                          </span>
                        ))}
                        {(['👍', '✅', '🙏'] as const).map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReactToMessage(msg.name, emoji)}
                            className="px-2 py-0.5 rounded bg-[#060d1a] hover:bg-slate-800 border border-sky-900/40 text-xs transition-colors"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Compose Bar */}
              <form onSubmit={handleQueueCustomMessage} className="flex items-center gap-2">
                <input
                  type="text"
                  value={composeText}
                  onChange={(e) => setComposeText(e.target.value)}
                  maxLength={2000}
                  placeholder={t.chatComposePlaceholder}
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg bg-[#060d1a] border border-sky-900/50 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={!composeText.trim()}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {t.chatSendBtn}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
