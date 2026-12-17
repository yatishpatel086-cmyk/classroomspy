import { useEffect, useState } from 'react';
import { Check, Lock, ShieldCheck, Trash2, Video } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { AuthorizedCamera, ClassroomSettings, Language } from '../types/classroom';

interface PrivacyConsentPanelProps {
  language: Language;
  settings: ClassroomSettings | null;
  authorizedCameras: AuthorizedCamera[];
  onSaveSettings: (
    updates: Partial<Omit<ClassroomSettings, 'teacherId' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  onRemoveCamera: (cameraId: string) => void;
}

export function PrivacyConsentPanel({
  language,
  settings,
  authorizedCameras,
  onSaveSettings,
  onRemoveCamera,
}: PrivacyConsentPanelProps) {
  const t = TRANSLATIONS[language];
  const [schoolAuth, setSchoolAuth] = useState(settings?.schoolAuthorized ?? false);
  const [parentConsent, setParentConsent] = useState(
    settings?.parentConsentConfirmed ?? false
  );
  const [signedBy, setSignedBy] = useState(settings?.authorizationSignedBy ?? '');
  const [classroomLabel, setClassroomLabel] = useState(
    settings?.classroomLabel ?? 'Classroom 1'
  );
  const [cloudVerify, setCloudVerify] = useState(
    settings?.cloudVerificationEnabled ?? false
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setSchoolAuth(settings.schoolAuthorized);
    setParentConsent(settings.parentConsentConfirmed);
    setSignedBy(settings.authorizationSignedBy);
    setClassroomLabel(settings.classroomLabel);
    setCloudVerify(settings.cloudVerificationEnabled);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      schoolAuthorized: schoolAuth,
      parentConsentConfirmed: parentConsent,
      authorizationSignedBy: signedBy,
      classroomLabel: classroomLabel || 'Classroom 1',
      cloudVerificationEnabled: cloudVerify,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Authorization & Consent Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-7 bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-sky-900/40">
          <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {t.consentBannerTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.consentBannerDesc}</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
            <span className="text-sm text-slate-200">{t.schoolAuthLabel}</span>
            <input
              type="checkbox"
              checked={schoolAuth}
              onChange={(e) => setSchoolAuth(e.target.checked)}
              className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
            <span className="text-sm text-slate-200">{t.parentConsentLabel}</span>
            <input
              type="checkbox"
              checked={parentConsent}
              onChange={(e) => setParentConsent(e.target.checked)}
              className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#060d1a] border border-sky-900/40 cursor-pointer">
            <div>
              <span className="text-sm text-slate-200 block">
                Enable Optional Cloud Frame Verification
              </span>
              <span className="text-xs text-slate-400">
                Off by default. Sends a single still image only when the teacher manually clicks Verify Scene.
              </span>
            </div>
            <input
              type="checkbox"
              checked={cloudVerify}
              onChange={(e) => setCloudVerify(e.target.checked)}
              className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              {t.signedByLabel}
            </label>
            <input
              type="text"
              value={signedBy}
              onChange={(e) => setSignedBy(e.target.value)}
              maxLength={100}
              placeholder="Principal / Class Teacher Name"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-[#060d1a] border border-sky-900/50 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              {t.classroomNameLabel}
            </label>
            <input
              type="text"
              value={classroomLabel}
              onChange={(e) => setClassroomLabel(e.target.value)}
              maxLength={80}
              placeholder="Std 5 - Room A"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-[#060d1a] border border-sky-900/50 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            {t.confirmConsentBtn}
          </button>

          {savedNotice && (
            <span className="text-xs text-emerald-400 font-medium">{t.settingsSaved}</span>
          )}
        </div>
      </form>

      {/* Privacy Guarantees & Authorized Cameras Registry */}
      <div className="xl:col-span-5 space-y-6">
        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-sky-900/40">
            <Lock className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-semibold text-slate-100">
              {t.privacyGuaranteesTitle}
            </h3>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            {t.privacyRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>

        <div className="bg-[#0b1528] border border-sky-900/40 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-sky-900/40">
            <Video className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-semibold text-slate-100">
              {t.authorizedCamerasTitle}
            </h3>
          </div>
          {authorizedCameras.length === 0 ? (
            <p className="text-sm text-slate-400">{t.noAuthorizedCameras}</p>
          ) : (
            <div className="divide-y divide-sky-900/30">
              {authorizedCameras.map((cam) => (
                <div
                  key={cam.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {cam.zoneName}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{cam.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCamera(cam.id)}
                    aria-label="Remove authorized camera"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
