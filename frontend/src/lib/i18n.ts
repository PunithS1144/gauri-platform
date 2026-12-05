import type { SupportedLanguage } from './types';

export interface UIStrings {
  tagline: string;
  nav: Record<string, string>;
  dashboard: {
    title: string;
    subtitle: string;
    scamRiskScore: string;
    trustScore: string;
    threatCount: string;
    aiConfidence: string;
    potentialLoss: string;
    scanBtn: string;
    voiceBtn: string;
    copilotBtn: string;
    howStopsTitle: string;
  };
  voiceGuardian: {
    badge: string;
    title: string;
    subtitle: string;
    welcome: string;
    welcomeSteps: [string, string];
    examplesLabel: string;
    examples: string[];
    pushToTalk: string;
    continuous: string;
    hybrid: string;
    askPlaceholder: string;
    askButton: string;
    clearChat: string;
    liveAnalysisTitle: string;
    scamRisk: string;
    confidenceScore: string;
    threatType: string;
    recommendedAction: string;
    demoTitle: string;
    playDemo: string;
  };
  common: {
    clearData: string;
    clearAll: string;
    notifications: string;
  };
  pages: {
    alertsTitle: string;
    alertsSubtitle: string;
    copilotTitle: string;
    reportsTitle: string;
    reportsSubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
  };
}

export const UI_STRINGS: Record<SupportedLanguage, UIStrings> = {
  en: {
    tagline: 'Stop Scams Before They Cost Anything.',
    nav: {
      '/': 'Dashboard',
      '/voice-guardian': 'Voice Guardian™',
      '/scam-lab': 'Scam Lab',
      '/scanner': 'Scam Scanner',
      '/voice': 'Voice Intelligence',
      '/copilot': 'AI Copilot',
      '/risk-twin': 'AI Risk Twin™',
      '/alerts': 'Alert Center',
      '/knowledge': 'Scam Knowledge Base',
      '/datasets': 'Dataset Center',
      '/datasets/transparency': 'How Was This Trained?',
      '/reports': 'Reports',
      '/testing': 'Testing & Readiness',
      '/settings': 'Settings',
    },
    dashboard: {
      title: 'Unified Scam & Deepfake Intelligence',
      subtitle:
        'Real-time cross-channel defense across SMS, WhatsApp, Email, Voice Calls, Deepfakes & Screenshots.',
      scamRiskScore: 'Scam Risk Score',
      trustScore: 'Trust Score',
      threatCount: 'Threat Count',
      aiConfidence: 'AI Confidence',
      potentialLoss: 'Potential Financial Loss',
      scanBtn: 'Scan Message / Image',
      voiceBtn: 'Analyze Voice Call',
      copilotBtn: 'Ask AI Copilot',
      howStopsTitle: 'How G.A.U.R.I Stops Scams',
    },
    voiceGuardian: {
      badge: 'Real-Time AI Voice Safety Companion',
      title: 'GAURI Voice Guardian™',
      subtitle:
        'Talk directly to GAURI during suspicious calls or messages — calm, simple, multilingual scam protection in real time.',
      welcome:
        'Hello! I am GAURI Voice Guardian™. Tap the microphone or type what a caller is saying, and I will protect you in real time.',
      welcomeSteps: [
        'Choose Push To Talk, Continuous Conversation, or Voice + Text Hybrid',
        'Ask any question or click Play Demo to test a live scam call',
      ],
      examplesLabel: 'Quick Example Questions:',
      examples: [
        'Is this bank call safe?',
        'They are asking for an OTP. What should I do?',
        'They claim to be police. Should I trust them?',
        'I received a WhatsApp message about KYC.',
        'Can you analyze this message?',
      ],
      pushToTalk: 'Push To Talk',
      continuous: 'Continuous',
      hybrid: 'Voice + Text',
      askPlaceholder: 'Type what the caller said or ask a question...',
      askButton: 'Ask GAURI',
      clearChat: 'Clear Chat',
      liveAnalysisTitle: 'Live Conversation Analysis',
      scamRisk: 'Scam Risk',
      confidenceScore: 'Confidence Score',
      threatType: 'Threat Type',
      recommendedAction: 'Recommended Action',
      demoTitle: 'Voice Demo Mode — Instant Judge Scenarios',
      playDemo: 'Play Demo',
    },
    common: {
      clearData: 'Clear Data',
      clearAll: 'Clear All Data',
      notifications: 'Live Event Pipeline',
    },
    pages: {
      alertsTitle: 'Alert Center',
      alertsSubtitle: 'Block scammers, configure family contacts, and dispatch SMS/Email alerts.',
      copilotTitle: 'G.A.U.R.I AI Copilot',
      reportsTitle: 'Reports Center',
      reportsSubtitle: 'Export forensic scam reports, voice clone investigations, and protection briefs.',
      settingsTitle: 'Platform Settings',
      settingsSubtitle: 'Manage AI failover, WebSocket/SSE transport, accessibility, and alert contacts.',
    },
  },
  hi: {
    tagline: 'नुकसान होने से पहले ही घोटालों को रोकें।',
    nav: {
      '/': 'डैशबोर्ड',
      '/voice-guardian': 'वॉइस गार्जियन™',
      '/scam-lab': 'स्कैम लैब',
      '/scanner': 'स्कैम स्कैनर',
      '/voice': 'वॉइस इंटेलिजेंस',
      '/copilot': 'एआई कोपायलट',
      '/risk-twin': 'एआई रिस्क ट्विन™',
      '/alerts': 'अलर्ट केंद्र',
      '/knowledge': 'स्कैम ज्ञान कोष',
      '/datasets': 'डेटासेट केंद्र',
      '/datasets/transparency': 'प्रशिक्षण पारदर्शिता',
      '/reports': 'रिपोर्ट्स',
      '/testing': 'टेस्टिंग और तैयारी',
      '/settings': 'सेटिंग्स',
    },
    dashboard: {
      title: 'एकीकृत स्कैम और डीपफेक सुरक्षा केंद्र',
      subtitle: 'SMS, WhatsApp, ईमेल, वॉइस कॉल, डीपफेक और स्क्रीनशॉट पर रीयल-टाइम सुरक्षा।',
      scamRiskScore: 'स्कैम जोखिम स्कोर',
      trustScore: 'विश्वास स्कोर',
      threatCount: 'खतरों की संख्या',
      aiConfidence: 'AI विश्वास',
      potentialLoss: 'संभावित आर्थिक नुकसान',
      scanBtn: 'संदेश / छवि स्कैन करें',
      voiceBtn: 'कॉल की जांच करें',
      copilotBtn: 'AI कोपायलट से पूछें',
      howStopsTitle: 'G.A.U.R.I घोटालों को कैसे रोकता है',
    },
    voiceGuardian: {
      badge: 'रीयल-टाइम AI वॉइस सुरक्षा साथी',
      title: 'गौरी वॉइस गार्जियन™',
      subtitle: 'संदिग्ध कॉल या संदेश के समय सीधे गौरी से बात करें — सरल हिंदी में तुरंत सुरक्षा मार्गदर्शन।',
      welcome:
        'नमस्ते! मैं गौरी वॉइस गार्जियन हूँ। माइक दबाएं या बताएं कि कॉलर क्या कह रहा है, मैं तुरंत आपकी सुरक्षा करूँगी।',
      welcomeSteps: [
        'पुश टू टॉक, लगातार बातचीत, या वॉइस + टेक्स्ट मोड चुनें',
        'कोई भी प्रश्न पूछें या नीचे Play Demo दबाकर परीक्षण करें',
      ],
      examplesLabel: 'त्वरित उदाहरण प्रश्न:',
      examples: [
        'क्या यह बैंक कॉल सुरक्षित है?',
        'वे ओटीपी मांग रहे हैं, मुझे क्या करना चाहिए?',
        'वे पुलिस होने का दावा कर रहे हैं, क्या भरोसा करूँ?',
        'मुझे केवाईसी का व्हाट्सएप संदेश मिला है।',
        'क्या आप इस संदेश की जांच कर सकती हैं?',
      ],
      pushToTalk: 'पुश टू टॉक',
      continuous: 'लगातार बातचीत',
      hybrid: 'वॉइस + टेक्स्ट',
      askPlaceholder: 'कॉलर ने जो कहा वह लिखें या प्रश्न पूछें...',
      askButton: 'गौरी से पूछें',
      clearChat: 'चैट साफ़ करें',
      liveAnalysisTitle: 'लाइव बातचीत विश्लेषण',
      scamRisk: 'स्कैम जोखिम',
      confidenceScore: 'विश्वास स्कोर',
      threatType: 'खतरे का प्रकार',
      recommendedAction: 'सुझाया गया कदम',
      demoTitle: 'वॉइस डेमो मोड — त्वरित परीक्षण',
      playDemo: 'डेमो चलाएं',
    },
    common: {
      clearData: 'डेटा साफ़ करें',
      clearAll: 'सभी डेटा साफ़ करें',
      notifications: 'लाइव इवेंट पाइपलाइन',
    },
    pages: {
      alertsTitle: 'अलर्ट केंद्र',
      alertsSubtitle: 'घोटालों को ब्लॉक करें, परिवार संपर्क सेट करें और SMS/ईमेल अलर्ट भेजें।',
      copilotTitle: 'गौरी एआई कोपायलट',
      reportsTitle: 'रिपोर्ट्स केंद्र',
      reportsSubtitle: 'स्कैम जांच रिपोर्ट और सुरक्षा सारांश डाउनलोड करें।',
      settingsTitle: 'प्लेटफ़ॉर्म सेटिंग्स',
      settingsSubtitle: 'AI मॉडल फेलओवर, सुरक्षा, सुगम्यता और डेटा नियंत्रण प्रबंधित करें।',
    },
  },
  kn: {
    tagline: 'ನಷ್ಟವಾಗುವ ಮೊದಲೇ ವಂಚನೆಗಳನ್ನು ತಡೆಯಿರಿ.',
    nav: {
      '/': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      '/voice-guardian': 'ವಾಯ್ಸ್ ಗಾರ್ಡಿಯನ್™',
      '/scam-lab': 'ಸ್ಕ್ಯಾಮ್ ಲ್ಯಾಬ್',
      '/scanner': 'ಸ್ಕ್ಯಾಮ್ ಸ್ಕ್ಯಾನರ್',
      '/voice': 'ವಾಯ್ಸ್ ವಿಶ್ಲೇಷಣೆ',
      '/copilot': 'AI ಕೋಪೈಲಟ್',
      '/risk-twin': 'AI ರಿಸ್ಕ್ ಟ್ವಿನ್™',
      '/alerts': 'ಎಚ್ಚರಿಕೆ ಕೇಂದ್ರ',
      '/knowledge': 'ವಂಚನೆ ಮಾಹಿತಿ ಕೋಶ',
      '/datasets': 'ಡೇಟಾಸೆಟ್ ಕೇಂದ್ರ',
      '/datasets/transparency': 'ತರಬೇತಿ ಪಾರದರ್ಶಕತೆ',
      '/reports': 'ವರದಿಗಳು',
      '/testing': 'ಪರೀಕ್ಷಾ ಕೇಂದ್ರ',
      '/settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    },
    dashboard: {
      title: 'ಏಕೀಕೃತ ವಂಚನೆ ಮತ್ತು ಡೀಪ್‌ಫೇಕ್ ರಕ್ಷಣೆ',
      subtitle: 'SMS, WhatsApp, ಇಮೇಲ್, ಧ್ವನಿ ಕರೆಗಳು ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳಲ್ಲಿ ತಕ್ಷಣದ ರಕ್ಷಣೆ.',
      scamRiskScore: 'ವಂಚನೆ ಅಪಾಯ ಸ್ಕೋರ್',
      trustScore: 'ಭರವಸೆ ಸ್ಕೋರ್',
      threatCount: 'ಪತ್ತೆಯಾದ ಬೆದರಿಕೆಗಳು',
      aiConfidence: 'AI ವಿಶ್ವಾಸ',
      potentialLoss: 'ಸಂಭಾವ್ಯ ಆರ್ಥಿಕ ನಷ್ಟ',
      scanBtn: 'ಸಂದೇಶ / ಚಿತ್ರ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
      voiceBtn: 'ಧ್ವನಿ ಕರೆ ಪರಿಶೀಲಿಸಿ',
      copilotBtn: 'AI ಕೋಪೈಲಟ್ ಕೇಳಿ',
      howStopsTitle: 'G.A.U.R.I ವಂಚನೆಗಳನ್ನು ಹೇಗೆ ತಡೆಯುತ್ತದೆ',
    },
    voiceGuardian: {
      badge: 'ನೈಜ-ಸಮಯದ AI ಧ್ವನಿ ಸುರಕ್ಷತಾ ಸಂಗಾತಿ',
      title: 'ಗೌರಿ ವಾಯ್ಸ್ ಗಾರ್ಡಿಯನ್™',
      subtitle: 'ಅನುಮಾನಾಸ್ಪದ ಕರೆ ಬಂದಾಗ ನೇರವಾಗಿ ಗೌರಿಯೊಂದಿಗೆ ಮಾತನಾಡಿ — ಸರಳ ಕನ್ನಡದಲ್ಲಿ ತಕ್ಷಣದ ಮಾರ್ಗದರ್ಶನ.',
      welcome:
        'ನಮಸ್ಕಾರ! ನಾನು ಗೌರಿ ವಾಯ್ಸ್ ಗಾರ್ಡಿಯನ್. ಮೈಕ್ ಒತ್ತಿ ಅಥವಾ ಕರೆ ಮಾಡಿದವರು ಏನು ಹೇಳುತ್ತಿದ್ದಾರೆಂದು ಟೈಪ್ ಮಾಡಿ.',
      welcomeSteps: [
        'ಪುಶ್ ಟು ಟಾಕ್, ನಿರಂತರ ಸಂಭಾಷಣೆ, ಅಥವಾ ಧ್ವನಿ + ಪಠ್ಯ ಆಯ್ಕೆಮಾಡಿ',
        'ಪ್ರಶ್ನೆ ಕೇಳಿ ಅಥವಾ Play Demo ಒತ್ತಿ ಪರೀಕ್ಷಿಸಿ',
      ],
      examplesLabel: 'ತ್ವರಿತ ಉದಾಹರಣೆ ಪ್ರಶ್ನೆಗಳು:',
      examples: [
        'ಈ ಬ್ಯಾಂಕ್ ಕರೆ ಸುರಕ್ಷಿತವೇ?',
        'ಅವರು OTP ಕೇಳುತ್ತಿದ್ದಾರೆ. ನಾನು ಏನು ಮಾಡಬೇಕು?',
        'ಅವರು ಪೊಲೀಸರು ಎಂದು ಹೇಳುತ್ತಿದ್ದಾರೆ. ನಂಬಬಹುದೇ?',
        'KYC ಬಗ್ಗೆ WhatsApp ಸಂದೇಶ ಬಂದಿದೆ.',
        'ಈ ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಬಹುದೇ?',
      ],
      pushToTalk: 'ಪುಶ್ ಟು ಟಾಕ್',
      continuous: 'ನಿರಂತರ ಸಂಭಾಷಣೆ',
      hybrid: 'ಧ್ವನಿ + ಪಠ್ಯ',
      askPlaceholder: 'ಕರೆ ಮಾಡಿದವರು ಹೇಳಿದ್ದನ್ನು ಟೈಪ್ ಮಾಡಿ...',
      askButton: 'ಗೌರಿಯನ್ನು ಕೇಳಿ',
      clearChat: 'ಚಾಟ್ ಅಳಿಸಿ',
      liveAnalysisTitle: 'ನೇರ ಸಂಭಾಷಣೆ ವಿಶ್ಲೇಷಣೆ',
      scamRisk: 'ವಂಚನೆ ಅಪಾಯ',
      confidenceScore: 'ವಿಶ್ವಾಸ ಸ್ಕೋರ್',
      threatType: 'ಬೆದರಿಕೆ ಪ್ರಕಾರ',
      recommendedAction: 'ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ',
      demoTitle: 'ವಾಯ್ಸ್ ಡೆಮೊ ಮೋಡ್',
      playDemo: 'ಡೆಮೊ ಪ್ಲೇ ಮಾಡಿ',
    },
    common: {
      clearData: 'ಡೇಟಾ ಅಳಿಸಿ',
      clearAll: 'ಎಲ್ಲಾ ಡೇಟಾ ಅಳಿಸಿ',
      notifications: 'ನೇರ ಘಟನೆಗಳ ಪೈಪ್‌ಲೈನ್',
    },
    pages: {
      alertsTitle: 'ಎಚ್ಚರಿಕೆ ಕೇಂದ್ರ',
      alertsSubtitle: 'ವಂಚಕರನ್ನು ನಿರ್ಬಂಧಿಸಿ, ಕುಟುಂಬ ಸಂಪರ್ಕಗಳನ್ನು ಹೊಂದಿಸಿ ಮತ್ತು SMS/ಇಮೇಲ್ ಕಳುಹಿಸಿ.',
      copilotTitle: 'ಗೌರಿ AI ಕೋಪೈಲಟ್',
      reportsTitle: 'ವರದಿಗಳ ಕೇಂದ್ರ',
      reportsSubtitle: 'ವಂಚನೆ ತನಿಖಾ ವರದಿಗಳು ಮತ್ತು ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶಿಗಳನ್ನು ರಫ್ತು ಮಾಡಿ.',
      settingsTitle: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
      settingsSubtitle: 'AI ಫೇಲ್‌ಓವರ್, ಸುರಕ್ಷತೆ, ಪ್ರವೇಶಾವಕಾಶ ಮತ್ತು ಡೇಟಾ ನಿರ್ವಹಣೆ.',
    },
  },
  te: {
    tagline: 'నష్టం జరగకముందే మోసాలను ఆపండి.',
    nav: {
      '/': 'డ్యాష్‌బోర్డ్',
      '/voice-guardian': 'వాయిస్ గార్డియన్™',
      '/scam-lab': 'స్కామ్ ల్యాబ్',
      '/scanner': 'స్కామ్ స్కానర్',
      '/voice': 'వాయిస్ ఇంటెలిజెన్స్',
      '/copilot': 'AI కోపైలట్',
      '/risk-twin': 'AI రిస్క్ ట్విన్™',
      '/alerts': 'అలర్ట్ సెంటర్',
      '/knowledge': 'స్కామ్ నాలెడ్జ్ బేస్',
      '/datasets': 'డేటాసెట్ సెంటర్',
      '/datasets/transparency': 'శిక్షణ పారదర్శకత',
      '/reports': 'రిపోర్ట్స్',
      '/testing': 'టెస్టింగ్ సెంటర్',
      '/settings': 'సెట్టింగ్స్',
    },
    dashboard: {
      title: 'ఏకీకృత స్కామ్ & డీప్‌ఫేక్ రక్షణ',
      subtitle: 'SMS, WhatsApp, ఇమెయిల్, వాయిస్ కాల్స్ మరియు స్క్రీన్‌షాట్లపై రియల్-టైమ్ రక్షణ.',
      scamRiskScore: 'స్కామ్ రిస్క్ స్కోర్',
      trustScore: 'ట్రస్ట్ స్కోర్',
      threatCount: 'గుర్తించిన ముప్పులు',
      aiConfidence: 'AI నమ్మకం',
      potentialLoss: 'సంభావ్య ఆర్థిక నష్టం',
      scanBtn: 'మెసేజ్ / చిత్రం స్కాన్',
      voiceBtn: 'వాయిస్ కాల్ విశ్లేషణ',
      copilotBtn: 'AI కోపైలట్ అడగండి',
      howStopsTitle: 'G.A.U.R.I మోసాలను ఎలా ఆపుతుంది',
    },
    voiceGuardian: {
      badge: 'రియల్-టైమ్ AI వాయిస్ సేఫ్టీ సహాయకుడు',
      title: 'గౌరీ వాయిస్ గార్డియన్™',
      subtitle: 'అనుమానాస్పద కాల్ సమయంలో గౌరీతో నేరుగా మాట్లాడండి — సరళమైన తెలుగులో తక్షణ మార్గదర్శనం.',
      welcome:
        'నమస్కారం! నేను గౌరీ వాయిస్ గార్డియన్. మైక్ నొక్కండి లేదా కాలర్ ఏమి చెబుతున్నారో టైప్ చేయండి.',
      welcomeSteps: [
        'పుష్ టు టాక్, కంటిన్యూయస్, లేదా వాయిస్ + టెక్స్ట్ ఎంచుకోండి',
        'ప్రశ్న అడగండి లేదా Play Demo క్లిక్ చేయండి',
      ],
      examplesLabel: 'త్వరిత ఉదాహరణ ప్రశ్నలు:',
      examples: [
        'ఈ బ్యాంక్ కాల్ సురక్షితమేనా?',
        'వాళ్ళు OTP అడుగుతున్నారు. నేను ఏమి చేయాలి?',
        'తాము పోలీసులమని చెబుతున్నారు. నమ్మవచ్చా?',
        'KYC గురించి WhatsApp మెసేజ్ వచ్చింది.',
        'ఈ మెసేజ్‌ని పరిశీలించగలరా?',
      ],
      pushToTalk: 'పుష్ టు టాక్',
      continuous: 'నిరంతర సంభాషణ',
      hybrid: 'వాయిస్ + టెక్స్ట్',
      askPlaceholder: 'కాలర్ చెప్పినది టైప్ చేయండి...',
      askButton: 'గౌరీని అడగండి',
      clearChat: 'చాట్ క్లియర్ చేయండి',
      liveAnalysisTitle: 'లైవ్ సంభాషణ విశ్లేషణ',
      scamRisk: 'స్కామ్ రిస్క్',
      confidenceScore: 'నమ్మకం స్కోర్',
      threatType: 'ముప్పు రకం',
      recommendedAction: 'సూచించిన చర్య',
      demoTitle: 'వాయిస్ డెమో మోడ్',
      playDemo: 'డెమో ప్లే చేయండి',
    },
    common: {
      clearData: 'డేటా క్లియర్',
      clearAll: 'అన్ని డేటాను క్లియర్ చేయండి',
      notifications: 'లైవ్ ఈవెంట్ పైప్‌లైన్',
    },
    pages: {
      alertsTitle: 'అలర్ట్ సెంటర్',
      alertsSubtitle: 'మోసగాళ్ళను బ్లాక్ చేయండి, కుటుంబ కాంటాక్ట్‌లను సెటప్ చేసి SMS/ఇమెయిల్ పంపండి.',
      copilotTitle: 'గౌరీ AI కోపైలట్',
      reportsTitle: 'రిపోర్ట్స్ సెంటర్',
      reportsSubtitle: 'స్కామ్ దర్యాప్తు నివేదికలు మరియు రక్షణ సారాంశాలను ఎగుమతి చేయండి.',
      settingsTitle: 'ప్లాట్‌ఫారమ్ సెట్టింగ్స్',
      settingsSubtitle: 'AI ఫెయిల్‌ఓవర్, భద్రత, యాక్సెసిబిలిటీ మరియు డేటా నిర్వహణ.',
    },
  },
  ta: {
    tagline: 'பணம் இழக்கும் முன்பே மோசடிகளைத் தடுக்கவும்.',
    nav: {
      '/': 'டாஷ்போர்டு',
      '/voice-guardian': 'வாய்ஸ் கார்டியன்™',
      '/scam-lab': 'ஸ்கேம் லேப்',
      '/scanner': 'ஸ்கேம் ஸ்கேனர்',
      '/voice': 'குரல் பகுப்பாய்வு',
      '/copilot': 'AI கோபைலட்',
      '/risk-twin': 'AI ரிஸ்க் ட்வின்™',
      '/alerts': 'எச்சரிக்கை மையம்',
      '/knowledge': 'மோசடி அறிவுத் தளம்',
      '/datasets': 'டேட்டாசெட் மையம்',
      '/datasets/transparency': 'பயிற்சி வெளிப்படைத்தன்மை',
      '/reports': 'அறிக்கைகள்',
      '/testing': 'சோதனை மையம்',
      '/settings': 'அமைப்புகள்',
    },
    dashboard: {
      title: 'ஒருங்கிணைந்த மோசடி & டீப்ஃபேக் பாதுகாப்பு',
      subtitle: 'SMS, WhatsApp, மின்னஞ்சல், குரல் அழைப்புகள் மற்றும் ஸ்கிரீன்ஷாட்களில் உடனடி பாதுகாப்பு.',
      scamRiskScore: 'மோசடி அபாய மதிப்பெண்',
      trustScore: 'நம்பிக்கை மதிப்பெண்',
      threatCount: 'கண்டறியப்பட்ட அச்சுறுத்தல்கள்',
      aiConfidence: 'AI உறுதித்தன்மை',
      potentialLoss: 'சாத்தியமான நிதி இழப்பு',
      scanBtn: 'செய்தி / படம் ஸ்கேன்',
      voiceBtn: 'அழைப்பை ஆய்வு செய்',
      copilotBtn: 'AI கோபைலட்டிடம் கேள்',
      howStopsTitle: 'G.A.U.R.I மோசடிகளை எவ்வாறு தடுக்கிறது',
    },
    voiceGuardian: {
      badge: 'நிகழ்நேர AI குரல் பாதுகாப்பு துணை',
      title: 'கௌரி வாய்ஸ் கார்டியன்™',
      subtitle: 'சந்தேகமான அழைப்பு வந்தால் கௌரியுடன் நேரடியாகப் பேசுங்கள் — எளிய தமிழில் உடனடி வழிகாட்டுதல்.',
      welcome:
        'வணக்கம்! நான் கௌரி வாய்ஸ் கார்டியன். மைக்கை அழுத்தவும் அல்லது அழைப்பாளர் என்ன சொல்கிறார் எனத் தட்டச்சு செய்யவும்.',
      welcomeSteps: [
        'புஷ் டு டாக், தொடர் உரையாடல், அல்லது குரல் + உரை முறையைத் தேர்ந்தெடுக்கவும்',
        'கேள்வி கேளுங்கள் அல்லது Play Demo அழுத்தி சோதிக்கவும்',
      ],
      examplesLabel: 'விரைவு எடுத்துக்காட்டு கேள்விகள்:',
      examples: [
        'இந்த வங்கி அழைப்பு பாதுகாப்பானதா?',
        'அவர்கள் OTP கேட்கிறார்கள். நான் என்ன செய்ய வேண்டும்?',
        'போலீஸ் எனக் கூறுகிறார்கள். நம்பலாமா?',
        'KYC பற்றி WhatsApp செய்தி வந்தது.',
        'இந்தச் செய்தியை ஆய்வு செய்ய முடியுமா?',
      ],
      pushToTalk: 'புஷ் டு டாக்',
      continuous: 'தொடர் உரையாடல்',
      hybrid: 'குரல் + உரை',
      askPlaceholder: 'அழைப்பாளர் கூறியதைத் தட்டச்சு செய்யவும்...',
      askButton: 'கௌரியிடம் கேள்',
      clearChat: 'அரட்டையை அழி',
      liveAnalysisTitle: 'நேரடி உரையாடல் பகுப்பாய்வு',
      scamRisk: 'மோசடி அபாயம்',
      confidenceScore: 'உறுதி மதிப்பெண்',
      threatType: 'அச்சுறுத்தல் வகை',
      recommendedAction: 'பரிந்துரைக்கப்பட்ட நடவடிக்கை',
      demoTitle: 'குரல் டெமோ முறை',
      playDemo: 'டெமோ இயக்கு',
    },
    common: {
      clearData: 'தரவை அழி',
      clearAll: 'அனைத்து தரவையும் அழி',
      notifications: 'நேரடி நிகழ்வு பைப்லைன்',
    },
    pages: {
      alertsTitle: 'எச்சரிக்கை மையம்',
      alertsSubtitle: 'மோசடியாளர்களைத் தடுக்கவும், குடும்பத் தொடர்புகளை அமைத்து SMS/மின்னஞ்சல் அனுப்பவும்.',
      copilotTitle: 'கௌரி AI கோபைலட்',
      reportsTitle: 'அறிக்கை மையம்',
      reportsSubtitle: 'மோசடி விசாரணை அறிக்கைகள் மற்றும் பாதுகாப்பு வழிகாட்டிகளைப் பதிவிறக்கவும்.',
      settingsTitle: 'தள அமைப்புகள்',
      settingsSubtitle: 'AI ஃபெயில்ஓவர், பாதுகாப்பு, அணுகல்தன்மை மற்றும் தரவு மேலாண்மை.',
    },
  },
};
