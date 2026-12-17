import type { Language } from '../types/classroom';

export interface AnnouncementPreset {
  id: string;
  gu: string;
  hi: string;
  en: string;
  category: 'calm' | 'attention' | 'hand' | 'study' | 'discipline';
}

export const ANNOUNCEMENT_PRESETS: AnnouncementPreset[] = [
  {
    id: 'sit_calmly',
    gu: 'બાળકો, શાંતિથી બેસો.',
    hi: 'बच्चों, शांति से बैठिए।',
    en: 'Children, please sit calmly.',
    category: 'calm',
  },
  {
    id: 'pay_attention',
    gu: 'બધા વિદ્યાર્થીઓ ધ્યાન આપો.',
    hi: 'सभी विद्यार्थी ध्यान दें।',
    en: 'All students, please pay attention.',
    category: 'attention',
  },
  {
    id: 'raise_hand',
    gu: 'જેને પ્રશ્ન પૂછવો હોય તે હાથ ઊંચો કરો.',
    hi: 'जिसे प्रश्न पूछना हो वह हाथ ऊपर करें।',
    en: 'Whoever has a question, please raise your hand.',
    category: 'hand',
  },
  {
    id: 'start_study',
    gu: 'બાળકો, હવે અભ્યાસ શરૂ કરીએ.',
    hi: 'बच्चों, अब पढ़ाई शुरू करते हैं।',
    en: 'Children, let us begin our lesson now.',
    category: 'study',
  },
  {
    id: 'maintain_discipline',
    gu: 'કૃપા કરીને વર્ગખંડમાં શિસ્ત જાળવો.',
    hi: 'कृपया कक्षा में अनुशासन बनाए रखें।',
    en: 'Please maintain discipline in the classroom.',
    category: 'discipline',
  },
];

export const TRANSLATIONS: Record<
  Language,
  {
    schoolName: string;
    appTitle: string;
    appSubtitle: string;
    signInTitle: string;
    signInDesc: string;
    signInButton: string;
    signOutButton: string;
    navLiveMonitor: string;
    navAlerts: string;
    navVoice: string;
    navSummary: string;
    navChat: string;
    navPrivacy: string;
    consentBannerTitle: string;
    consentBannerDesc: string;
    confirmConsentBtn: string;
    schoolAuthLabel: string;
    parentConsentLabel: string;
    signedByLabel: string;
    classroomNameLabel: string;
    cameraSectionTitle: string;
    connectCameraBtn: string;
    disconnectCameraBtn: string;
    switchCameraLabel: string;
    addAuthorizedCameraBtn: string;
    authorizedCamerasTitle: string;
    noAuthorizedCameras: string;
    cameraDisconnectedTitle: string;
    cameraDisconnectedDesc: string;
    cameraDeniedDesc: string;
    cameraNoDeviceDesc: string;
    visionStatusLabel: string;
    visionReady: string;
    visionLoading: string;
    visionUnavailable: string;
    visionIdle: string;
    privacyZeroStorageBadge: string;
    localProcessingNote: string;
    verifyWithCloudBtn: string;
    cloudVerifyDisabledNote: string;
    participantsApproxLabel: string;
    seatedParticipatingLabel: string;
    handsRaisedLabel: string;
    standingMovingLabel: string;
    distractedLabel: string;
    groupActivityLabel: string;
    crowdingMotionLabel: string;
    safetyConcernLabel: string;
    teacherVerifyDisclaimer: string;
    alertsTitle: string;
    alertsEmpty: string;
    pendingVerification: string;
    verifiedStatus: string;
    dismissedStatus: string;
    verifyBtn: string;
    dismissBtn: string;
    sensitivityLabel: string;
    sensitivityLow: string;
    sensitivityMedium: string;
    sensitivityHigh: string;
    alertTogglesTitle: string;
    voiceAssistantTitle: string;
    voiceEnableToggle: string;
    voiceRequireApprovalNote: string;
    voiceDisabledWarning: string;
    speakNowBtn: string;
    customAnnouncementPlaceholder: string;
    approveAndSpeakBtn: string;
    browserSpeechFallbackLabel: string;
    recentAnnouncementsTitle: string;
    dailySummaryTitle: string;
    totalObservationsLabel: string;
    verifiedAlertsStatLabel: string;
    announcementsStatLabel: string;
    peakParticipantsLabel: string;
    privacyGuaranteesTitle: string;
    privacyRules: string[];
    alertMessages: {
      noisy: string;
      movingAround: string;
      needsAttention: string;
      handRaised: string;
      safetyConcern: string;
      groupActivity: string;
    };
    cameraStatuses: {
      disconnected: string;
      requesting_permission: string;
      connected: string;
      permission_denied: string;
      no_device_found: string;
      error: string;
    };
    yes: string;
    no: string;
    saveSettingsBtn: string;
    settingsSaved: string;
    recordedLabel: string;
    motionEventsLabel: string;
    peakMotionLabel: string;
    lastRecordedLabel: string;
    autoSnapshotLabel: string;
    autoDownloadLabel: string;
    autoVoiceLabel: string;
    phoneAlertTitle: string;
    phonePlaceholder: string;
    autoSendPhoneLabel: string;
    snapshotsSectionTitle: string;
    snapshotsEmpty: string;
    downloadPhotoBtn: string;
    sendWhatsappBtn: string;
    sendSmsBtn: string;
    sendBothBtn: string;
    sharePhotoBtn: string;
    copyInfoBtn: string;
    copiedInfoLabel: string;
    gatewayUnavailableNote: string;
    chatConnectTitle: string;
    chatConnectDesc: string;
    chatPrereqTitle: string;
    chatPrereqWorkspace: string;
    chatPrereqConsole: string;
    chatOpenConsoleBtn: string;
    chatSpacesTitle: string;
    chatRefreshBtn: string;
    chatCreateSpaceBtn: string;
    chatNewSpacePlaceholder: string;
    chatSearchSpacesPlaceholder: string;
    chatSpacesEmpty: string;
    chatDisconnectBtn: string;
    chatSelectSpacePrompt: string;
    chatComposePlaceholder: string;
    chatSendBtn: string;
    chatMessagesEmpty: string;
    chatShareSummaryBtn: string;
    chatShareAlertBtn: string;
    chatShareSnapshotBtn: string;
    chatSendToChatBtn: string;
    chatConfirmCancel: string;
    chatConfirmProceed: string;
    chatAppNotConfiguredTitle: string;
    chatReconnectBtn: string;
    chatSelectSpaceHint: string;
  }
> = {
  gu: {
    schoolName: 'ભીખાપુરા પ્રાથમિક શાળા',
    appTitle: 'સ્માર્ટ ક્લાસરૂમ AI મોનિટરિંગ',
    appSubtitle: 'શિક્ષક સહાયક અને ગોપનીયતા-પ્રથમ વર્ગખંડ નિરીક્ષણ',
    signInTitle: 'ભીખાપુરા પ્રાથમિક શાળા — શિક્ષક પ્રવેશ',
    signInDesc: 'અધિકૃત વર્ગખંડ કેમેરા, સ્માર્ટ ચેતવણીઓ અને ગુજરાતી વોઇસ આસિસ્ટન્ટ માટે તમારા Google ખાતાથી સાઇન ઇન કરો.',
    signInButton: 'Google વડે સાઇન ઇન કરો',
    signOutButton: 'સાઇન આઉટ',
    navLiveMonitor: 'લાઇવ મોનિટર',
    navAlerts: 'ચેતવણીઓ',
    navVoice: 'ગુજરાતી અવાજ',
    navSummary: 'દૈનિક સારાંશ',
    navChat: 'ગૂગલ ચેટ',
    navPrivacy: 'ગોપનીયતા અને મંજૂરી',
    consentBannerTitle: 'શાળા અધિકૃતતા અને વાલી સંમતિ આવશ્યક',
    consentBannerDesc: 'લાઇવ કેમેરા શરૂ કરતા પહેલા કૃપા કરીને ખાતરી કરો કે શાળાની મંજૂરી અને વાલીઓની સંમતિ પ્રાપ્ત થઈ છે. કોઈ વિડિઓ અથવા ઓડિયો રેકોર્ડ કરવામાં આવતો નથી.',
    confirmConsentBtn: 'મંજૂરી સાચવો',
    schoolAuthLabel: 'શાળા વહીવટી મંજૂરી પ્રાપ્ત છે',
    parentConsentLabel: 'વાલીઓની જાણકારી અને સંમતિ પ્રાપ્ત છે',
    signedByLabel: 'મંજૂરી આપનાર (આચાર્ય / શિક્ષક)',
    classroomNameLabel: 'વર્ગખંડનું નામ',
    cameraSectionTitle: 'લાઇવ વર્ગખંડ કેમેરા ફીડ',
    connectCameraBtn: 'અધિકૃત કેમેરા ચાલુ કરો',
    disconnectCameraBtn: 'કેમેરા બંધ કરો',
    switchCameraLabel: 'કેમેરા પસંદ કરો',
    addAuthorizedCameraBtn: 'વર્તમાન કેમેરા અધિકૃત કરો',
    authorizedCamerasTitle: 'અધિકૃત વર્ગખંડ કેમેરા',
    noAuthorizedCameras: 'હજુ સુધી કોઈ કેમેરા ઉમેરવામાં આવ્યો નથી. નીચે લાઇવ કેમેરા કનેક્ટ કરીને ઉમેરો.',
    cameraDisconnectedTitle: 'કેમેરા બંધ / ડિસ્કનેક્ટ છે',
    cameraDisconnectedDesc: 'કોઈ છુપું નિરીક્ષણ નથી. લાઇવ વિશ્લેષણ શરૂ કરવા માટે ઉપરનું "અધિકૃત કેમેરા ચાલુ કરો" બટન દબાવો.',
    cameraDeniedDesc: 'બ્રાઉઝર કેમેરાની મંજૂરી નકારી છે. કૃપા કરીને બ્રાઉઝર સેટિંગ્સમાં કેમેરાની મંજૂરી આપો.',
    cameraNoDeviceDesc: 'આ ઉપકરણ પર કોઈ વેબકેમ મળ્યો નથી. USB અથવા બિલ્ટ-ઇન કેમેરા જોડો.',
    visionStatusLabel: 'સ્થાનિક AI વિઝન એન્જિન',
    visionReady: 'સ્થાનિક વિઝન સક્રિય',
    visionLoading: 'AI મોડેલ લોડ થઈ રહ્યું છે...',
    visionUnavailable: 'AI મોડેલ ઉપલબ્ધ નથી',
    visionIdle: 'કેમેરા ચાલુ થવાની રાહ જોઈ રહ્યું છે',
    privacyZeroStorageBadge: 'વિડિઓ રેકોર્ડિંગ બંધ · ફક્ત સ્થાનિક પ્રક્રિયા',
    localProcessingNote: 'વિડિઓ ફ્રેમ્સ ફક્ત આ ઉપકરણ પર પ્રોસેસ થાય છે. કોઈ ચહેરાની ઓળખ કે વિડિઓ સંગ્રહ નથી.',
    verifyWithCloudBtn: 'શિક્ષક ચકાસણી સહાય (વૈકલ્પિક AI)',
    cloudVerifyDisabledNote: 'ગોપનીયતા માટે ક્લાઉડ ચકાસણી બંધ છે. તમે તેને ગોપનીયતા ટૅબમાં ચાલુ કરી શકો છો.',
    participantsApproxLabel: 'અંદાજિત હાજર વિદ્યાર્થીઓ',
    seatedParticipatingLabel: 'બેસીને ભાગ લઈ રહ્યા છે',
    handsRaisedLabel: 'હાથ ઊંચા કર્યા છે',
    standingMovingLabel: 'ઊભા / હલનચલન કરી રહ્યા છે',
    distractedLabel: 'ધ્યાન વિચલિત જણાઈ રહ્યું છે',
    groupActivityLabel: 'જૂથ પ્રવૃત્તિ',
    crowdingMotionLabel: 'વધુ પડતી ભીડ / ઝડપી હલનચલન',
    safetyConcernLabel: 'સલામતી ચકાસણી સૂચન',
    teacherVerifyDisclaimer: 'AI અવલોકન માત્ર સૂચન છે — હલનચલન કે આજુબાજુ જોવું એ ગેરશિસ્ત નથી. શિક્ષકની ચકાસણી જરૂરી છે.',
    alertsTitle: 'સ્માર્ટ શિક્ષક ચેતવણીઓ',
    alertsEmpty: 'હજુ સુધી કોઈ ચેતવણી નોંધાઈ નથી. જ્યારે કેમેરા સક્રિય હશે ત્યારે અવલોકનો અહીં દેખાશે.',
    pendingVerification: 'ચકાસણી બાકી',
    verifiedStatus: 'શિક્ષકે ચકાસ્યું',
    dismissedStatus: 'રદ કર્યું',
    verifyBtn: 'ચકાસો (સાચું)',
    dismissBtn: 'અવગણો',
    sensitivityLabel: 'ચેતવણી સંવેદનશીલતા',
    sensitivityLow: 'ઓછી',
    sensitivityMedium: 'મધ્યમ',
    sensitivityHigh: 'વધુ',
    alertTogglesTitle: 'સક્રિય ચેતવણી પ્રકારો',
    voiceAssistantTitle: 'ગુજરાતી AI વોઇસ આસિસ્ટન્ટ',
    voiceEnableToggle: 'વર્ગખંડ વોઇસ જાહેરાતો સક્રિય કરો',
    voiceRequireApprovalNote: 'શિક્ષકની મંજૂરી વગર કોઈ અવાજ વગાડવામાં આવશે નહીં.',
    voiceDisabledWarning: 'વોઇસ જાહેરાતો હાલ બંધ છે. અવાજ વગાડવા માટે ઉપરનો સ્વીચ ચાલુ કરો.',
    speakNowBtn: 'જાહેરાત સંભળાવો',
    customAnnouncementPlaceholder: 'ગુજરાતી, હિન્દી અથવા અંગ્રેજીમાં કસ્ટમ સૂચના લખો...',
    approveAndSpeakBtn: 'મંજૂર કરો અને બોલો',
    browserSpeechFallbackLabel: 'બ્રાઉઝર અવાજ વાપરો',
    recentAnnouncementsTitle: 'તાજેતરની જાહેરાતો',
    dailySummaryTitle: 'આજનો વર્ગખંડ પ્રવૃત્તિ સારાંશ',
    totalObservationsLabel: 'કુલ અવલોકનો',
    verifiedAlertsStatLabel: 'ચકાસેલી ચેતવણીઓ',
    announcementsStatLabel: 'વોઇસ જાહેરાતો',
    peakParticipantsLabel: 'મહત્તમ અંદાજિત હાજરી',
    privacyGuaranteesTitle: 'બાળ સુરક્ષા અને ગોપનીયતા નિયમો',
    privacyRules: [
      'કોઈ છુપું કે ગુપ્ત કેમેરા નિરીક્ષણ નહીં — કેમેરા સ્થિતિ હંમેશા સ્પષ્ટ દેખાય છે.',
      'કોઈ ચહેરાની ઓળખ (Facial Recognition) કે બાયોમેટ્રિક ડેટા સંગ્રહ નહીં.',
      'કોઈ લાગણી વિશ્લેષણ કે વ્યક્તિગત વિદ્યાર્થી પ્રોફાઇલિંગ નહીં.',
      'કોઈ ઓડિયો રેકોર્ડિંગ કે માઇક્રોફોન ઍક્સેસ નહીં.',
      'ડિફોલ્ટ રૂપે કોઈ વિડિઓ રેકોર્ડ કે સ્ટોર કરવામાં આવતો નથી.',
      'બધા AI અવલોકનો માટે શિક્ષકની ચકાસણી અનિવાર્ય છે.',
    ],
    alertMessages: {
      noisy: 'વર્ગખંડમાં અવાજ/હલચલ વધી રહી હોય તેવું જણાય છે.',
      movingAround: 'કેટલાક વિદ્યાર્થીઓ વર્ગખંડમાં ફરી રહ્યા છે.',
      needsAttention: 'વર્ગખંડની પ્રવૃત્તિ પર શિક્ષકનું ધ્યાન જરૂરી છે.',
      handRaised: 'એક વિદ્યાર્થીએ હાથ ઊંચો કર્યો છે.',
      safetyConcern: 'સંભવિત સલામતી ચિંતા જણાઈ છે — કૃપા કરીને તપાસો.',
      groupActivity: 'વિદ્યાર્થીઓ જૂથ પ્રવૃત્તિમાં ભાગ લઈ રહ્યા છે.',
    },
    cameraStatuses: {
      disconnected: 'ડિસ્કનેક્ટ',
      requesting_permission: 'મંજૂરી માંગી રહ્યું છે...',
      connected: 'લાઇવ કનેક્ટેડ',
      permission_denied: 'મંજૂરી નકારી',
      no_device_found: 'કેમેરા મળ્યો નથી',
      error: 'કનેક્શન ભૂલ',
    },
    yes: 'હા',
    no: 'ના',
    saveSettingsBtn: 'સેટિંગ્સ સાચવો',
    settingsSaved: 'સેટિંગ્સ સફળતાપૂર્વક સાચવવામાં આવ્યા.',
    recordedLabel: 'નોંધાયેલ',
    motionEventsLabel: 'નોંધાયેલ મોશન ક્રિયા',
    peakMotionLabel: 'મહત્તમ હલનચલન',
    lastRecordedLabel: 'છેલ્લી નોંધ',
    autoSnapshotLabel: 'હલનચલન પર ઓટો ફોટો પાડો',
    autoDownloadLabel: 'ફોટો ઓટો-ડાઉનલોડ કરો',
    autoVoiceLabel: 'હલનચલન પર AI ઓટો-સૂચના (બાળકોને અવાજ)',
    phoneAlertTitle: 'ફોન નંબર (SMS / WhatsApp ચેતવણી)',
    phonePlaceholder: '+919876543210',
    autoSendPhoneLabel: 'હલનચલન પર ફોન પર ઓટો મેસેજ મોકલો (જો ગેટવે ઉપલબ્ધ હોય)',
    snapshotsSectionTitle: 'હલનચલન પર કેપ્ચર થયેલ ફોટા',
    snapshotsEmpty: 'હજુ સુધી કોઈ મોશન ફોટો કેપ્ચર થયો નથી. કેમેરા ચાલુ કરીને "હલનચલન પર ઓટો ફોટો" સક્રિય કરો.',
    downloadPhotoBtn: 'ડાઉનલોડ',
    sendWhatsappBtn: 'WhatsApp (ફોટો + માહિતી)',
    sendSmsBtn: 'SMS મેસેજ',
    sendBothBtn: 'WhatsApp + SMS બંને',
    sharePhotoBtn: 'ફોટો + માહિતી શેર કરો',
    copyInfoBtn: 'માહિતી કોપી',
    copiedInfoLabel: 'કોપી થયું',
    gatewayUnavailableNote: 'સર્વર પર ઓટો SMS/WhatsApp ગેટવે સેટ નથી — ફોટામાં માહિતી સાથે નીચેના બટનથી WhatsApp, SMS કે શેર કરો.',
    chatConnectTitle: 'શાળાના સ્ટાફ માટે ગૂગલ ચેટ કનેક્ટ કરો',
    chatConnectDesc: 'ભીખાપુરા પ્રાથમિક શાળાના સ્ટાફ રૂમ અથવા આચાર્ય ગૂગલ ચેટ સ્પેસમાં વર્ગખંડની ચેતવણીઓ, ફોટા અને દૈનિક સારાંશ મોકલો.',
    chatPrereqTitle: 'જરૂરી પૂર્વશરતો',
    chatPrereqWorkspace: 'Google Chat ઍક્સેસ ધરાવતું Business અથવા Enterprise Google Workspace ખાતું જરૂરી છે (સામાન્ય @gmail.com ખાતા સપોર્ટેડ નથી).',
    chatPrereqConsole: 'Google Cloud Console માં Google Chat API > Configuration પર જઈને એપનું નામ, અવતાર URL અને વર્ણન સેટ કરવું જરૂરી છે.',
    chatOpenConsoleBtn: 'Google Chat Configuration ખોલો',
    chatSpacesTitle: 'ગૂગલ ચેટ સ્પેસ',
    chatRefreshBtn: 'રિફ્રેશ',
    chatCreateSpaceBtn: 'નવું સ્પેસ બનાવો',
    chatNewSpacePlaceholder: 'નવા સ્પેસનું નામ (દા.ત. શાળા સ્ટાફ)',
    chatSearchSpacesPlaceholder: 'સ્પેસ શોધો...',
    chatSpacesEmpty: 'કોઈ Google Chat સ્પેસ મળ્યું નથી. ઉપરથી નવું સ્પેસ બનાવો અથવા તમારા Workspace ખાતાની ખાતરી કરો.',
    chatDisconnectBtn: 'ડિસ્કનેક્ટ',
    chatSelectSpacePrompt: 'સંદેશાઓ જોવા અથવા મોકલવા માટે ડાબી બાજુથી એક Google Chat સ્પેસ પસંદ કરો.',
    chatComposePlaceholder: 'સ્ટાફને સંદેશ લખો...',
    chatSendBtn: 'મોકલો',
    chatMessagesEmpty: 'આ સ્પેસમાં હજુ સુધી કોઈ સંદેશ નથી.',
    chatShareSummaryBtn: 'દૈનિક સારાંશ મોકલો',
    chatShareAlertBtn: 'તાજેતરની ચેતવણી મોકલો',
    chatShareSnapshotBtn: 'તાજેતરનો ફોટો મોકલો',
    chatSendToChatBtn: 'Google Chat પર મોકલો',
    chatConfirmCancel: 'રદ કરો',
    chatConfirmProceed: 'મંજૂર કરી મોકલો',
    chatAppNotConfiguredTitle: 'Google Chat એપ કોન્ફિગર થયેલ નથી',
    chatReconnectBtn: 'ફરી સાઇન ઇન કરો',
    chatSelectSpaceHint: 'Google Chat પર મોકલતા પહેલા કૃપા કરીને ગૂગલ ચેટ ટૅબમાં કનેક્ટ કરીને સ્પેસ પસંદ કરો.',
  },
  hi: {
    schoolName: 'भीखापुरा प्राथमिक विद्यालय',
    appTitle: 'स्मार्ट क्लासरूम AI मॉनिटरिंग',
    appSubtitle: 'शिक्षक सहायक और गोपनीयता-प्रथम कक्षा निगरानी',
    signInTitle: 'भीखापुरा प्राथमिक विद्यालय — शिक्षक लॉगिन',
    signInDesc: 'अधिकृत कक्षा कैमरे, स्मार्ट अलर्ट और आवाज़ घोषणाओं के लिए Google खाते से साइन इन करें।',
    signInButton: 'Google से साइन इन करें',
    signOutButton: 'साइन आउट',
    navLiveMonitor: 'लाइव मॉनिटर',
    navAlerts: 'स्मार्ट अलर्ट',
    navVoice: 'वॉइस असिस्टेंट',
    navSummary: 'दैनिक सारांश',
    navChat: 'गूगल चैट',
    navPrivacy: 'गोपनीयता एवं सहमति',
    consentBannerTitle: 'विद्यालय अनुमति और अभिभावक सहमति आवश्यक',
    consentBannerDesc: 'लाइव कैमरा शुरू करने से पहले सुनिश्चित करें कि विद्यालय प्राधिकरण और अभिभावक सहमति प्राप्त हो चुकी है। कोई वीडियो या ऑडियो रिकॉर्ड नहीं होता।',
    confirmConsentBtn: 'सहमति सहेजें',
    schoolAuthLabel: 'विद्यालय प्रशासन की अनुमति प्राप्त है',
    parentConsentLabel: 'अभिभावक सहमति प्राप्त है',
    signedByLabel: 'अधिकृत करने वाले (प्रधानाचार्य / शिक्षक)',
    classroomNameLabel: 'कक्षा का नाम',
    cameraSectionTitle: 'लाइव कक्षा कैमरा फीड',
    connectCameraBtn: 'अधिकृत कैमरा चालू करें',
    disconnectCameraBtn: 'कैमरा बंद करें',
    switchCameraLabel: 'कैमरा चुनें',
    addAuthorizedCameraBtn: 'वर्तमान कैमरा अधिकृत करें',
    authorizedCamerasTitle: 'अधिकृत कक्षा कैमरे',
    noAuthorizedCameras: 'अभी कोई कैमरा पंजीकृत नहीं है। नीचे लाइव कैमरा जोड़कर पंजीकृत करें।',
    cameraDisconnectedTitle: 'कैमरा डिस्कनेक्ट है',
    cameraDisconnectedDesc: 'कोई गुप्त निगरानी नहीं। लाइव विश्लेषण शुरू करने के लिए "अधिकृत कैमरा चालू करें" दबाएं।',
    cameraDeniedDesc: 'ब्राउज़र में कैमरा अनुमति अस्वीकृत है। कृपया ब्राउज़र सेटिंग्स में अनुमति दें।',
    cameraNoDeviceDesc: 'कोई वेबकैम नहीं मिला। कृपया USB या बिल्ट-इन कैमरा कनेक्ट करें।',
    visionStatusLabel: 'स्थानीय AI विज़न इंजन',
    visionReady: 'स्थानीय विज़न तैयार',
    visionLoading: 'AI मॉडल लोड हो रहा है...',
    visionUnavailable: 'AI मॉडल उपलब्ध नहीं',
    visionIdle: 'कैमरा चालू होने की प्रतीक्षा',
    privacyZeroStorageBadge: 'कोई वीडियो संग्रह नहीं · केवल स्थानीय प्रोसेसिंग',
    localProcessingNote: 'वीडियो केवल इस डिवाइस पर प्रोसेस होता है। कोई फेस रिकॉग्निशन या स्टोरेज नहीं है।',
    verifyWithCloudBtn: 'शिक्षक सत्यापन सहायता (वैकल्पिक AI)',
    cloudVerifyDisabledNote: 'गोपनीयता के लिए क्लाउड सत्यापन बंद है। आप इसे गोपनीयता टैब में सक्षम कर सकते हैं।',
    participantsApproxLabel: 'अनुमानित उपस्थित छात्र',
    seatedParticipatingLabel: 'बैठकर भाग ले रहे हैं',
    handsRaisedLabel: 'हाथ ऊपर किए हैं',
    standingMovingLabel: 'खड़े / घूम रहे हैं',
    distractedLabel: 'ध्यान भटका हुआ प्रतीत',
    groupActivityLabel: 'समूह गतिविधि',
    crowdingMotionLabel: 'भीड़ या असामान्य हलचल',
    safetyConcernLabel: 'संभावित सुरक्षा जांच',
    teacherVerifyDisclaimer: 'AI अवलोकन केवल सुझाव हैं — हलचल या इधर-उधर देखना अपने आप अनुशासनहीनता नहीं है। शिक्षक सत्यापन आवश्यक है।',
    alertsTitle: 'स्मार्ट शिक्षक अलर्ट',
    alertsEmpty: 'अभी कोई अलर्ट नहीं है। कैमरा सक्रिय होने पर अवलोकन यहाँ दिखाई देंगे।',
    pendingVerification: 'सत्यापन लंबित',
    verifiedStatus: 'शिक्षक द्वारा सत्यापित',
    dismissedStatus: 'खारिज',
    verifyBtn: 'सत्यापित करें',
    dismissBtn: 'खारिज करें',
    sensitivityLabel: 'अलर्ट संवेदनशीलता',
    sensitivityLow: 'कम',
    sensitivityMedium: 'मध्यम',
    sensitivityHigh: 'उच्च',
    alertTogglesTitle: 'सक्रिय अलर्ट प्रकार',
    voiceAssistantTitle: 'शिक्षक-नियंत्रित वॉइस असिस्टेंट',
    voiceEnableToggle: 'कक्षा वॉइस घोषणाएं सक्षम करें',
    voiceRequireApprovalNote: 'हर घोषणा के लिए शिक्षक की स्वीकृति आवश्यक है।',
    voiceDisabledWarning: 'वॉइस घोषणाएं बंद हैं। चलाने के लिए ऊपर टॉगल चालू करें।',
    speakNowBtn: 'घोषणा चलाएं',
    customAnnouncementPlaceholder: 'गुजराती, हिंदी या अंग्रेज़ी में संदेश लिखें...',
    approveAndSpeakBtn: 'स्वीकृत करें और बोलें',
    browserSpeechFallbackLabel: 'ब्राउज़र वॉइस उपयोग करें',
    recentAnnouncementsTitle: 'हाल की घोषणाएं',
    dailySummaryTitle: 'आज का कक्षा गतिविधि सारांश',
    totalObservationsLabel: 'कुल अवलोकन',
    verifiedAlertsStatLabel: 'सत्यापित अलर्ट',
    announcementsStatLabel: 'वॉइस घोषणाएं',
    peakParticipantsLabel: 'अधिकतम अनुमानित संख्या',
    privacyGuaranteesTitle: 'गोपनीयता एवं बाल सुरक्षा गारंटी',
    privacyRules: [
      'कोई गुप्त निगरानी नहीं — कैमरा स्थिति हमेशा स्पष्ट प्रदर्शित होती है।',
      'कोई फेशियल रिकॉग्निशन या बायोमेट्रिक पहचान नहीं।',
      'कोई भावना पहचान या व्यक्तिगत छात्र प्रोफाइलिंग नहीं।',
      'कोई ऑडियो रिकॉर्डिंग या माइक्रोफ़ोन उपयोग नहीं।',
      'डिफ़ॉल्ट रूप से कोई वीडियो संग्रह नहीं।',
      'सभी AI सुझावों पर शिक्षक का सत्यापन अनिवार्य है।',
    ],
    alertMessages: {
      noisy: 'कक्षा में शोर या हलचल बढ़ती हुई प्रतीत हो रही है।',
      movingAround: 'कई छात्र कक्षा में घूमते दिखाई दे रहे हैं।',
      needsAttention: 'कक्षा गतिविधि पर शिक्षक का ध्यान आवश्यक है।',
      handRaised: 'एक छात्र ने हाथ ऊपर किया है।',
      safetyConcern: 'संभावित सुरक्षा चिंता का संकेत — कृपया जांचें।',
      groupActivity: 'छात्र समूह गतिविधि में भाग ले रहे हैं।',
    },
    cameraStatuses: {
      disconnected: 'डिस्कनेक्टेड',
      requesting_permission: 'अनुमति मांग रहा है...',
      connected: 'लाइव कनेक्टेड',
      permission_denied: 'अनुमति अस्वीकृत',
      no_device_found: 'कैमरा नहीं मिला',
      error: 'कनेक्शन त्रुटि',
    },
    yes: 'हाँ',
    no: 'नहीं',
    saveSettingsBtn: 'सेटिंग्स सहेजें',
    settingsSaved: 'सेटिंग्स सहेजी गईं।',
    recordedLabel: 'दर्ज',
    motionEventsLabel: 'दर्ज मोशन क्रिया',
    peakMotionLabel: 'अधिकतम हलचल',
    lastRecordedLabel: 'अंतिम दर्ज',
    autoSnapshotLabel: 'हलचल पर ऑटो फोटो कैप्चर',
    autoDownloadLabel: 'फोटो ऑटो-डाउनलोड करें',
    autoVoiceLabel: 'हलचल पर AI ऑटो-सूचना (बच्चों को आवाज़)',
    phoneAlertTitle: 'फ़ोन नंबर (SMS / WhatsApp अलर्ट)',
    phonePlaceholder: '+919876543210',
    autoSendPhoneLabel: 'हलचल पर फ़ोन पर ऑटो संदेश भेजें (गेटवे उपलब्ध होने पर)',
    snapshotsSectionTitle: 'हलचल पर कैप्चर किए गए फोटो',
    snapshotsEmpty: 'अभी कोई मोशन फोटो कैप्चर नहीं हुआ है। कैमरा चालू करें और ऑटो फोटो सक्षम करें।',
    downloadPhotoBtn: 'डाउनलोड',
    sendWhatsappBtn: 'WhatsApp (फोटो + जानकारी)',
    sendSmsBtn: 'SMS संदेश',
    sendBothBtn: 'WhatsApp + SMS दोनों',
    sharePhotoBtn: 'फोटो + जानकारी शेयर करें',
    copyInfoBtn: 'जानकारी कॉपी',
    copiedInfoLabel: 'कॉपी हुआ',
    gatewayUnavailableNote: 'सर्वर पर ऑटो SMS/WhatsApp गेटवे सेट नहीं है — फोटो में जानकारी के साथ नीचे दिए बटन से WhatsApp, SMS या शेयर करें।',
    chatConnectTitle: 'विद्यालय स्टाफ के लिए Google Chat कनेक्ट करें',
    chatConnectDesc: 'भीखापुरा प्राथमिक विद्यालय के Google Chat स्पेस में कक्षा अलर्ट, कैप्चर किए गए फोटो और दैनिक सारांश सीधे साझा करें।',
    chatPrereqTitle: 'आवश्यक पूर्व-शर्तें',
    chatPrereqWorkspace: 'Google Chat एक्सेस वाला Business या Enterprise Google Workspace खाता आवश्यक है (उपभोक्ता @gmail.com खाते समर्थित नहीं हैं)।',
    chatPrereqConsole: 'Google Cloud Console में Google Chat API > Configuration पर जाकर ऐप का नाम, अवतार URL और विवरण सेट करना आवश्यक है।',
    chatOpenConsoleBtn: 'Google Chat Configuration खोलें',
    chatSpacesTitle: 'Google Chat स्पेस',
    chatRefreshBtn: 'रिफ्रेश',
    chatCreateSpaceBtn: 'नया स्पेस बनाएं',
    chatNewSpacePlaceholder: 'नए स्पेस का नाम (जैसे स्कूल स्टाफ)',
    chatSearchSpacesPlaceholder: 'स्पेस खोजें...',
    chatSpacesEmpty: 'कोई Google Chat स्पेस नहीं मिला। ऊपर से नया स्पेस बनाएं या Workspace खाता जांचें।',
    chatDisconnectBtn: 'डिस्कनेक्ट',
    chatSelectSpacePrompt: 'संदेश देखने या भेजने के लिए बाईं ओर से एक Google Chat स्पेस चुनें।',
    chatComposePlaceholder: 'स्टाफ को संदेश लिखें...',
    chatSendBtn: 'भेजें',
    chatMessagesEmpty: 'इस स्पेस में अभी कोई संदेश नहीं है।',
    chatShareSummaryBtn: 'दैनिक सारांश भेजें',
    chatShareAlertBtn: 'ताज़ा अलर्ट भेजें',
    chatShareSnapshotBtn: 'ताज़ा फोटो भेजें',
    chatSendToChatBtn: 'Google Chat पर भेजें',
    chatConfirmCancel: 'रद्द करें',
    chatConfirmProceed: 'पुष्टि करें और आगे बढ़ें',
    chatAppNotConfiguredTitle: 'Google Chat ऐप कॉन्फ़िगर नहीं है',
    chatReconnectBtn: 'पुनः साइन इन करें',
    chatSelectSpaceHint: 'भेजने से पहले कृपया Google Chat टैब में साइन इन करके एक स्पेस चुनें।',
  },
  en: {
    schoolName: 'Bhikhapura Primary School',
    appTitle: 'Smart Classroom AI Monitor',
    appSubtitle: 'Teacher Assistant & Privacy-First Classroom Observation',
    signInTitle: 'Bhikhapura Primary School — Teacher Sign In',
    signInDesc: 'Sign in with your authorized Google account to manage classroom cameras, smart alerts, and Gujarati voice announcements.',
    signInButton: 'Sign in with Google',
    signOutButton: 'Sign Out',
    navLiveMonitor: 'Live Monitor',
    navAlerts: 'Smart Alerts',
    navVoice: 'Voice Assistant',
    navSummary: 'Daily Summary',
    navChat: 'Google Chat',
    navPrivacy: 'Privacy & Consent',
    consentBannerTitle: 'School Authorization & Parent Consent Required',
    consentBannerDesc: 'Before activating a classroom camera, confirm that school administration authorization and parent consent are in place. No video or audio is recorded.',
    confirmConsentBtn: 'Save Authorization',
    schoolAuthLabel: 'School administration authorization obtained',
    parentConsentLabel: 'Parent consent and notice confirmed',
    signedByLabel: 'Authorized By (Principal / Teacher)',
    classroomNameLabel: 'Classroom Label',
    cameraSectionTitle: 'Live Classroom Camera Feed',
    connectCameraBtn: 'Connect Authorized Camera',
    disconnectCameraBtn: 'Turn Camera Off',
    switchCameraLabel: 'Select Camera',
    addAuthorizedCameraBtn: 'Authorize Active Camera',
    authorizedCamerasTitle: 'Authorized Class Cameras',
    noAuthorizedCameras: 'No saved cameras yet. Connect a camera below and authorize it for quick switching.',
    cameraDisconnectedTitle: 'Camera Disconnected',
    cameraDisconnectedDesc: 'No hidden surveillance. Press "Connect Authorized Camera" above to request webcam permission and start local observation.',
    cameraDeniedDesc: 'Camera permission was denied in the browser. Please allow camera access in browser site settings and retry.',
    cameraNoDeviceDesc: 'No camera device detected on this computer or tablet. Please connect a webcam and refresh.',
    visionStatusLabel: 'Local Vision Engine',
    visionReady: 'Local Vision Active',
    visionLoading: 'Loading Vision Model...',
    visionUnavailable: 'Vision Model Unavailable',
    visionIdle: 'Waiting for Camera',
    privacyZeroStorageBadge: 'Zero Video Storage · Local Processing',
    localProcessingNote: 'Video frames are analyzed locally in your browser. No facial recognition, no audio recording, and no video storage.',
    verifyWithCloudBtn: 'Verify Scene with Cloud AI (Optional)',
    cloudVerifyDisabledNote: 'Opt-in cloud frame verification is off for strict local-only privacy. Enable it in Privacy & Consent if needed.',
    participantsApproxLabel: 'Approx. Participants',
    seatedParticipatingLabel: 'Seated & Participating',
    handsRaisedLabel: 'Hands Raised',
    standingMovingLabel: 'Standing / Moving',
    distractedLabel: 'Appearing Distracted',
    groupActivityLabel: 'Group Activity',
    crowdingMotionLabel: 'Crowding / Rapid Motion',
    safetyConcernLabel: 'Safety Check Needed',
    teacherVerifyDisclaimer: 'AI observations are suggestions only — movement or looking away does not mean misbehavior. Teacher verification is always required.',
    alertsTitle: 'Smart Teacher Alerts',
    alertsEmpty: 'No alerts recorded yet. When the live camera observes notable classroom activity, alerts will appear here for your verification.',
    pendingVerification: 'Needs Verification',
    verifiedStatus: 'Verified by Teacher',
    dismissedStatus: 'Dismissed',
    verifyBtn: 'Verify Observation',
    dismissBtn: 'Dismiss',
    sensitivityLabel: 'Alert Sensitivity',
    sensitivityLow: 'Low',
    sensitivityMedium: 'Medium',
    sensitivityHigh: 'High',
    alertTogglesTitle: 'Active Alert Categories',
    voiceAssistantTitle: 'Teacher-Controlled Gujarati Voice Assistant',
    voiceEnableToggle: 'Enable Classroom Voice Announcements',
    voiceRequireApprovalNote: 'Every announcement requires explicit teacher approval before speaking.',
    voiceDisabledWarning: 'Voice announcements are currently turned off. Enable the classroom setting above to broadcast.',
    speakNowBtn: 'Broadcast Announcement',
    customAnnouncementPlaceholder: 'Type a custom announcement in Gujarati, Hindi, or English...',
    approveAndSpeakBtn: 'Approve & Speak',
    browserSpeechFallbackLabel: 'Use Browser Speech',
    recentAnnouncementsTitle: 'Recent Approved Announcements',
    dailySummaryTitle: 'Daily Classroom Activity Summary',
    totalObservationsLabel: 'Total Observations',
    verifiedAlertsStatLabel: 'Verified Alerts',
    announcementsStatLabel: 'Announcements Sent',
    peakParticipantsLabel: 'Peak Approx. Participants',
    privacyGuaranteesTitle: 'Privacy & Child Safety Commitments',
    privacyRules: [
      'No hidden surveillance — camera status is always prominently displayed.',
      'No facial recognition, face embeddings, or biometric student identification.',
      'No emotion recognition, individual student profiling, or automated punishment.',
      'No audio recording or microphone access.',
      'No video recording or background video storage by default.',
      'All AI observations are surfaced as suggestions requiring teacher verification.',
    ],
    alertMessages: {
      noisy: 'Classroom activity suggests the room may be becoming noisy.',
      movingAround: 'Several students appear to be standing or moving around.',
      needsAttention: 'Classroom activity may need teacher attention.',
      handRaised: 'A student appears to have raised a hand.',
      safetyConcern: 'Possible safety concern or rapid crowding detected — please verify.',
      groupActivity: 'Students appear engaged in a group activity.',
    },
    cameraStatuses: {
      disconnected: 'Disconnected',
      requesting_permission: 'Requesting Permission...',
      connected: 'Live Connected',
      permission_denied: 'Permission Denied',
      no_device_found: 'No Camera Found',
      error: 'Camera Error',
    },
    yes: 'Yes',
    no: 'No',
    saveSettingsBtn: 'Save Settings',
    settingsSaved: 'Settings saved to Firestore.',
    recordedLabel: 'Recorded',
    motionEventsLabel: 'Recorded Motion Activity',
    peakMotionLabel: 'Peak Motion',
    lastRecordedLabel: 'Last Recorded',
    autoSnapshotLabel: 'Auto-capture photo on motion',
    autoDownloadLabel: 'Auto-download captured photo',
    autoVoiceLabel: 'Auto AI voice instruction on motion',
    phoneAlertTitle: 'Phone Number (SMS / WhatsApp Alerts)',
    phonePlaceholder: '+919876543210',
    autoSendPhoneLabel: 'Auto-send alert to phone when motion occurs (requires server gateway)',
    snapshotsSectionTitle: 'Captured Motion Snapshots',
    snapshotsEmpty: 'No motion snapshots captured yet. Connect camera and enable auto-capture on motion.',
    downloadPhotoBtn: 'Download',
    sendWhatsappBtn: 'WhatsApp (Photo + Info)',
    sendSmsBtn: 'SMS Message',
    sendBothBtn: 'WhatsApp + SMS',
    sharePhotoBtn: 'Share Photo + Info',
    copyInfoBtn: 'Copy Info',
    copiedInfoLabel: 'Copied',
    gatewayUnavailableNote: 'Automatic server SMS/WhatsApp gateway is not configured — photo includes embedded info, use WhatsApp, SMS, or Share Photo + Info below.',
    chatConnectTitle: 'Connect Google Chat for School Staff',
    chatConnectDesc: 'Share classroom observation alerts, captured motion snapshots, and daily activity summaries directly with your school Google Chat spaces.',
    chatPrereqTitle: 'Required Prerequisites',
    chatPrereqWorkspace: 'Requires a Business or Enterprise Google Workspace account with Google Chat enabled (consumer @gmail.com accounts are not supported by the Chat API).',
    chatPrereqConsole: 'Requires configuring the Google Chat app (App name, Avatar URL, and Description) on Google Chat API > Configuration in Google Cloud Console.',
    chatOpenConsoleBtn: 'Open Google Chat Configuration',
    chatSpacesTitle: 'Google Chat Spaces',
    chatRefreshBtn: 'Refresh',
    chatCreateSpaceBtn: 'Create Space',
    chatNewSpacePlaceholder: 'New space name (e.g. School Staff)',
    chatSearchSpacesPlaceholder: 'Filter spaces...',
    chatSpacesEmpty: 'No Google Chat spaces found for this account yet. Create a space above or verify Workspace Chat access.',
    chatDisconnectBtn: 'Disconnect',
    chatSelectSpacePrompt: 'Select a Google Chat space on the left to view messages and send classroom updates.',
    chatComposePlaceholder: 'Write a message to staff...',
    chatSendBtn: 'Send',
    chatMessagesEmpty: 'No messages in this space yet.',
    chatShareSummaryBtn: 'Share Daily Summary',
    chatShareAlertBtn: 'Share Latest Alert',
    chatShareSnapshotBtn: 'Share Latest Photo',
    chatSendToChatBtn: 'Send to Google Chat',
    chatConfirmCancel: 'Cancel',
    chatConfirmProceed: 'Confirm & Proceed',
    chatAppNotConfiguredTitle: 'Google Chat App Not Configured',
    chatReconnectBtn: 'Reconnect Google Chat',
    chatSelectSpaceHint: 'Connect Google Chat and choose a space in the Google Chat tab first.',
  },
};
