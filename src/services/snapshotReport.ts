import { TRANSLATIONS } from '../i18n/translations';
import type { Language, MotionSnapshot } from '../types/classroom';

export function formatSnapshotReport(
  snap: Pick<
    MotionSnapshot,
    | 'capturedAt'
    | 'classroomLabel'
    | 'summary'
    | 'motionScore'
    | 'approximateParticipants'
    | 'seatedParticipating'
    | 'standingOrMovingCount'
    | 'handsRaisedCount'
    | 'groupActivityDetected'
    | 'possibleSafetyConcern'
    | 'aiInstructionText'
    | 'cameraLabel'
  >,
  language: Language
): string {
  const t = TRANSLATIONS[language];
  const dt = new Date(snap.capturedAt);
  const dateStr = dt.toLocaleDateString();
  const timeStr = dt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  if (language === 'gu') {
    const lines = [
      `🏫 ${t.schoolName} (${snap.classroomLabel})`,
      `📅 ${dateStr} · 🕒 ${timeStr} · 📷 ${snap.cameraLabel}`,
      `📌 ${snap.summary}`,
      `👥 અંદાજિત વિદ્યાર્થી: ${snap.approximateParticipants} | બેઠેલા: ${snap.seatedParticipating} | ઊભા/હલનચલન: ${snap.standingOrMovingCount} | હાથ ઊંચા: ${snap.handsRaisedCount}`,
      `📊 હલનચલન: ${snap.motionScore}% | જૂથ પ્રવૃત્તિ: ${snap.groupActivityDetected ? 'હા' : 'ના'} | સલામતી તપાસ: ${snap.possibleSafetyConcern ? 'હા' : 'ના'}`,
    ];
    if (snap.aiInstructionText) {
      lines.push(`🔊 AI સૂચના: "${snap.aiInstructionText}"`);
    }
    return lines.join('\n');
  }

  if (language === 'hi') {
    const lines = [
      `🏫 ${t.schoolName} (${snap.classroomLabel})`,
      `📅 ${dateStr} · 🕒 ${timeStr} · 📷 ${snap.cameraLabel}`,
      `📌 ${snap.summary}`,
      `👥 अनुमानित छात्र: ${snap.approximateParticipants} | बैठे: ${snap.seatedParticipating} | खड़े/चलते: ${snap.standingOrMovingCount} | हाथ ऊपर: ${snap.handsRaisedCount}`,
      `📊 हलचल: ${snap.motionScore}% | समूह गतिविधि: ${snap.groupActivityDetected ? 'हाँ' : 'नहीं'} | सुरक्षा जांच: ${snap.possibleSafetyConcern ? 'हाँ' : 'नहीं'}`,
    ];
    if (snap.aiInstructionText) {
      lines.push(`🔊 AI सूचना: "${snap.aiInstructionText}"`);
    }
    return lines.join('\n');
  }

  const lines = [
    `🏫 ${t.schoolName} (${snap.classroomLabel})`,
    `📅 ${dateStr} · 🕒 ${timeStr} · 📷 ${snap.cameraLabel}`,
    `📌 ${snap.summary}`,
    `👥 Approx. Students: ${snap.approximateParticipants} | Seated: ${snap.seatedParticipating} | Standing/Moving: ${snap.standingOrMovingCount} | Hands Raised: ${snap.handsRaisedCount}`,
    `📊 Motion: ${snap.motionScore}% | Group Activity: ${snap.groupActivityDetected ? 'Yes' : 'No'} | Safety Check: ${snap.possibleSafetyConcern ? 'Yes' : 'No'}`,
  ];
  if (snap.aiInstructionText) {
    lines.push(`🔊 AI Guidance: "${snap.aiInstructionText}"`);
  }
  return lines.join('\n');
}
