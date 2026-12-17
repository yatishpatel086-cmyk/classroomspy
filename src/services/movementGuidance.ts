import type {
  AiMovementInstruction,
  Language,
  LiveObservationMetrics,
  MovementPattern,
} from '../types/classroom';

function buildAccurateMajorityGuidance(
  metrics: LiveObservationMetrics,
  language: Language
): { instruction: string; summary: string } {
  const total = Math.max(
    metrics.approximateParticipants,
    metrics.seatedParticipating + metrics.standingOrMovingCount
  );
  const seated = metrics.seatedParticipating;
  const moving = metrics.standingOrMovingCount;
  const hands = metrics.handsRaisedCount;
  const ratio = metrics.majorityRatio;
  const pattern = metrics.movementPattern;

  if (language === 'gu') {
    switch (pattern) {
      case 'safety_rush':
        return {
          instruction:
            'બાળકો, બધા તરત જ દોડાદોડી બંધ કરો, ધીમે ચાલો અને સુરક્ષિત રીતે પોતાની જગ્યાએ બેસી જાઓ.',
          summary: `બહુમતીમાં ઝડપી હલનચલન અને ભીડ (${moving}/${total || 1} હલનચલનમાં · ${metrics.motionScore}% ગતિ)`,
        };
      case 'high_movement_running':
        return {
          instruction:
            'બાળકો, વર્ગખંડમાં મોટાભાગના વિદ્યાર્થીઓ ઊભા કે દોડતા જણાય છે — કૃપા કરીને બધા શાંતિથી પોતપોતાની જગ્યાએ બેસો.',
          summary: `બહુમતી ઊભા/ઝડપી હલનચલનમાં (${moving}/${total || 1} · ${ratio}%)`,
        };
      case 'standing_walking':
        return {
          instruction:
            'બાળકો, મોટાભાગના વિદ્યાર્થીઓ ઊભા છે કે ફરી રહ્યા છે — કૃપા કરીને શાંતિથી પોતાની બેઠક પર બેસી જાઓ.',
          summary: `બહુમતી ઊભા/ચાલતા જણાયા (${moving}/${total || 1} · ${ratio}%)`,
        };
      case 'hand_raised_question':
        return {
          instruction:
            hands > 1
              ? 'શાબાશ બાળકો! વારાફરતી શાંતિથી હાથ ઊંચો રાખીને પોતાનો પ્રશ્ન પૂછો.'
              : 'શાબાશ! જે વિદ્યાર્થીએ હાથ ઊંચો કર્યો છે તે શાંતિથી પોતાનો પ્રશ્ન પૂછો, બાકીના બધા ધ્યાન આપો.',
          summary: `મોટાભાગના બેઠેલા (${seated}/${total || 1}) · ${hands} હાથ ઊંચા`,
        };
      case 'active_group_work':
        return {
          instruction:
            'ખૂબ સરસ બાળકો, મોટાભાગના વિદ્યાર્થીઓ જૂથમાં ભણી રહ્યા છે — ધીમા અવાજે અને સહકારથી કામ ચાલુ રાખો.',
          summary: `બહુમતી જૂથ પ્રવૃત્તિમાં (${seated}/${total || 1} · ${ratio}%)`,
        };
      case 'gentle_fidgeting':
        return {
          instruction:
            'બધા વિદ્યાર્થીઓ કૃપા કરીને બોર્ડ તરફ ધ્યાન આપો, હવે આપણે સાથે મળીને અભ્યાસ કરીએ.',
          summary: `બહુમતીનું ધ્યાન વિચલિત જણાયું (${metrics.appearingDistractedCount}/${total || 1} · ${ratio}%)`,
        };
      case 'calm_learning':
      default:
        return {
          instruction:
            moving > 0 && seated > moving
              ? 'ખૂબ સરસ બાળકો, મોટાભાગના વિદ્યાર્થીઓ શાંતિથી ભણી રહ્યા છે — જે ઊભા છે તે પણ શાંતિથી બેસી જાઓ.'
              : 'શાબાશ બાળકો! બધા વિદ્યાર્થીઓ શાંતિથી અને ધ્યાનથી અભ્યાસ કરી રહ્યા છો, આ જ રીતે ચાલુ રાખો.',
          summary: `બહુમતી શાંત અભ્યાસમાં (${seated}/${total || 1} બેઠેલા · ${ratio}%)`,
        };
    }
  }

  if (language === 'hi') {
    switch (pattern) {
      case 'safety_rush':
        return {
          instruction:
            'बच्चों, तुरंत दौड़ना बंद करें, कृपया धीरे चलें और सुरक्षित अपनी जगह पर बैठ जाएं।',
          summary: `बहुमत में तेज़ हलचल और भीड़ (${moving}/${total || 1} · ${metrics.motionScore}% गति)`,
        };
      case 'high_movement_running':
        return {
          instruction:
            'बच्चों, कक्षा में अधिकांश विद्यार्थी खड़े या तेज़ घूमते दिख रहे हैं — कृपया सभी शांति से अपनी जगह बैठें।',
          summary: `बहुमत अधिक हलचल में (${moving}/${total || 1} · ${ratio}%)`,
        };
      case 'standing_walking':
        return {
          instruction:
            'बच्चों, अधिकांश विद्यार्थी खड़े हैं या चल रहे हैं — कृपया शांति से अपनी सीट पर बैठ जाएं।',
          summary: `बहुमत खड़े/चलते हुए (${moving}/${total || 1} · ${ratio}%)`,
        };
      case 'hand_raised_question':
        return {
          instruction:
            hands > 1
              ? 'शाबाश बच्चों! बारी-बारी से शांति से हाथ ऊपर रखकर अपना प्रश्न पूछें।'
              : 'शाबाश! जिस विद्यार्थी ने हाथ ऊपर किया है वह शांति से अपना प्रश्न पूछें, बाकी सब ध्यान दें।',
          summary: `अधिकांश बैठे हैं (${seated}/${total || 1}) · ${hands} हाथ ऊपर`,
        };
      case 'active_group_work':
        return {
          instruction:
            'बहुत अच्छे बच्चों, अधिकांश छात्र समूह में पढ़ रहे हैं — धीमी आवाज़ में सहयोग से काम जारी रखें।',
          summary: `बहुमत समूह गतिविधि में (${seated}/${total || 1} · ${ratio}%)`,
        };
      case 'gentle_fidgeting':
        return {
          instruction:
            'सभी विद्यार्थी कृपया बोर्ड की ओर ध्यान दें, अब हम साथ मिलकर पढ़ाई करते हैं।',
          summary: `बहुमत का ध्यान भटका दिखा (${metrics.appearingDistractedCount}/${total || 1} · ${ratio}%)`,
        };
      case 'calm_learning':
      default:
        return {
          instruction:
            moving > 0 && seated > moving
              ? 'बहुत अच्छे बच्चों, अधिकांश छात्र शांति से पढ़ रहे हैं — जो खड़े हैं वे भी शांति से बैठ जाएं।'
              : 'शाबाश बच्चों! सभी शांति और ध्यान से पढ़ाई कर रहे हैं, इसी तरह जारी रखें।',
          summary: `बहुमत शांत पढ़ाई में (${seated}/${total || 1} बैठे · ${ratio}%)`,
        };
    }
  }

  switch (pattern) {
    case 'safety_rush':
      return {
        instruction:
          'Children, please stop rushing immediately, walk slowly, and return safely to your seats.',
        summary: `Majority rapid movement/crowding (${moving}/${total || 1} moving · ${metrics.motionScore}% motion)`,
      };
    case 'high_movement_running':
      return {
        instruction:
          'Children, most of the class is moving rapidly — please settle down and sit calmly in your seats.',
        summary: `Majority in high movement (${moving}/${total || 1} · ${ratio}%)`,
      };
    case 'standing_walking':
      return {
        instruction:
          'Students, most of the class is standing or walking — please return gently to your seats.',
        summary: `Majority standing/walking (${moving}/${total || 1} · ${ratio}%)`,
      };
    case 'hand_raised_question':
      return {
        instruction:
          hands > 1
            ? 'Well done! Please keep your hands raised and ask your questions one by one calmly.'
            : 'Well done! The student with a raised hand may ask their question calmly while everyone listens.',
        summary: `Majority seated (${seated}/${total || 1}) · ${hands} hand raised`,
      };
    case 'active_group_work':
      return {
        instruction:
          'Great teamwork children! Most of you are working in groups — keep collaborating softly.',
        summary: `Majority in group activity (${seated}/${total || 1} · ${ratio}%)`,
      };
    case 'gentle_fidgeting':
      return {
        instruction:
          'Everyone, please bring your focus back to the board so we can continue learning together.',
        summary: `Majority distracted (${metrics.appearingDistractedCount}/${total || 1} · ${ratio}%)`,
      };
    case 'calm_learning':
    default:
      return {
        instruction:
          moving > 0 && seated > moving
            ? 'Great job, most students are seated and focused — those standing, please sit down calmly too.'
            : 'Well done children! Keep learning calmly and attentively.',
        summary: `Majority seated calmly (${seated}/${total || 1} · ${ratio}%)`,
      };
  }
}

export async function generateMovementInstruction(
  metrics: LiveObservationMetrics,
  language: Language
): Promise<AiMovementInstruction> {
  const localFallback = buildAccurateMajorityGuidance(metrics, language);

  try {
    const resp = await fetch('/api/voice/movement-instruction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language,
        movementPattern: metrics.movementPattern,
        motionScore: metrics.motionScore,
        approximateParticipants: metrics.approximateParticipants,
        standingOrMovingCount: metrics.standingOrMovingCount,
        handsRaisedCount: metrics.handsRaisedCount,
        seatedParticipating: metrics.seatedParticipating,
        appearingDistractedCount: metrics.appearingDistractedCount,
        groupActivityDetected: metrics.groupActivityDetected,
        crowdingOrUnusualMotion: metrics.crowdingOrUnusualMotion,
        possibleSafetyConcern: metrics.possibleSafetyConcern,
        majorityRatio: metrics.majorityRatio,
        majorityStateLabel: metrics.majorityStateLabel,
        consensusConfidence: metrics.consensusConfidence,
      }),
    });

    if (resp.ok) {
      const data = (await resp.json()) as {
        instructionText?: string;
        movementSummary?: string;
      };
      if (data.instructionText && data.instructionText.trim().length > 0) {
        return {
          instructionText: data.instructionText.trim(),
          movementSummary: data.movementSummary?.trim() || localFallback.summary,
          movementPattern: metrics.movementPattern,
          timestamp: Date.now(),
          source: 'gemini_ai',
        };
      }
    }
  } catch {
    // fallback cleanly to majority-based movement guidance
  }

  return {
    instructionText: localFallback.instruction,
    movementSummary: localFallback.summary,
    movementPattern: metrics.movementPattern,
    timestamp: Date.now(),
    source: 'local_rule',
  };
}
