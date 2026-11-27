import { LanguageCode, PortalId } from "../types";

export interface PortalMeta {
  id: PortalId;
  name: string;
  shortName: string;
  subtitle: string;
  keyActs: string;
  helplineBanner?: {
    title: string;
    numbers: Array<{ label: string; number: string; note: string }>;
  };
  quickQuestions: string[];
  recommendedFlows: string[];
}

export const PORTALS: PortalMeta[] = [
  {
    id: "cooperative",
    name: "Cooperative Societies & Governance",
    shortName: "Cooperative",
    subtitle: "State & Multi-State Acts, Dairy Co-ops, PACS, FPOs, voting rights, AGM quorum, audits & Registrar disputes",
    keyActs: "Multi-State Cooperative Societies Act 2002 (Amended 2023) · State Co-op Acts · Model PACS & Dairy Bylaws · Companies Act Ch. XXIA (FPO)",
    helplineBanner: {
      title: "Cooperative Governance & Statutory Escalation",
      numbers: [
        { label: "CRCS Portal", number: "crcs.gov.in", note: "Multi-State Societies" },
        { label: "NALSA Free Legal Aid", number: "15100", note: "Toll-Free National Helpline" },
      ],
    },
    quickQuestions: [
      "What are my voting rights in a cooperative society election?",
      "The Board cancelled my membership without notice—what can I do?",
      "How do I demand audited balance sheets and AGM minutes from the Secretary?",
      "How can farmers register a new Dairy Cooperative or FPO?",
    ],
    recommendedFlows: ["coop_voting_eligibility", "coop_grievance_draft", "coop_registration_guide"],
  },
  {
    id: "constitution",
    name: "Constitutional Rights & Indian Judiciary",
    shortName: "Constitution",
    subtitle: "Fundamental Rights (Art. 12–35), Five Writs (Art. 32 & 226), DPSP, Fundamental Duties, Court Hierarchy & NALSA",
    keyActs: "Constitution of India (Parts III, IV, IVA, V, VI & IXB) · Legal Services Authorities Act 1987 · Gram Nyayalayas Act 2008",
    helplineBanner: {
      title: "Free Constitutional & Court Legal Aid (Guaranteed under Art. 39A & Sec. 12)",
      numbers: [
        { label: "NALSA Legal Aid", number: "15100", note: "Free Advocate & Court Fee Waiver" },
        { label: "Police / Emergency", number: "112", note: "24×7 National Emergency" },
      ],
    },
    quickQuestions: [
      "Explain the 5 Constitutional Writs under Articles 32 and 226 simply",
      "Who is eligible for a free lawyer under NALSA 15100?",
      "Explain the complete Indian Judiciary hierarchy from Supreme Court to Gram Nyayalaya",
      "What are my rights under Article 21 and Article 22 if arrested?",
    ],
    recommendedFlows: ["civic_rti_draft"],
  },
  {
    id: "women",
    name: "Women's Legal Services",
    shortName: "Women",
    subtitle: "Domestic Violence (PWDVA 2005), Workplace POSH Act 2013 & ICC, Maintenance (144 BNSS), Dowry, Maternity & Property",
    keyActs: "PWDVA 2005 · POSH Act 2013 · Sec. 144 BNSS (125 CrPC) · Dowry Prohibition Act · Maternity Benefit Act · Hindu Succession (Amendment) Act 2005",
    helplineBanner: {
      title: "Immediate Women's Safety & Free Legal Aid Helplines (24×7 Confidential)",
      numbers: [
        { label: "Women Helpline", number: "181", note: "24×7 Crisis, Shelter & Protection Officer" },
        { label: "National Emergency", number: "112", note: "Immediate Police Dispatch" },
        { label: "NALSA Free Lawyer", number: "15100", note: "All Women Automatically Eligible" },
      ],
    },
    quickQuestions: [
      "What protection and residence rights do I have under the Domestic Violence Act 2005?",
      "My employer has not formed a POSH Internal Complaints Committee (ICC)—where do I file?",
      "How can I claim monthly maintenance under Section 144 BNSS?",
      "Do married daughters have an equal share in ancestral property?",
    ],
    recommendedFlows: ["women_safety_checklist", "civic_rti_draft"],
  },
  {
    id: "children",
    name: "Child Legal Services",
    shortName: "Children",
    subtitle: "POCSO Act 2012, Juvenile Justice & CWC Reporting, Right to Education (Art. 21A), Child Labour & Child Marriage Laws",
    keyActs: "POCSO Act 2012 · Juvenile Justice Act 2015 · RTE Act 2009 (Art. 21A) · Child Labour Prohibition Act · PCMA 2006",
    helplineBanner: {
      title: "24×7 Child Rescue, Protection & CWC Reporting Helplines",
      numbers: [
        { label: "Childline India", number: "1098", note: "24×7 Emergency Rescue & CWC Support" },
        { label: "Police Emergency", number: "112", note: "Immediate Intervention" },
        { label: "Free Legal Aid", number: "15100", note: "All Children Below 18 Eligible" },
      ],
    },
    quickQuestions: [
      "How does mandatory reporting and child-friendly statement recording work under POCSO?",
      "How do I report an abandoned or abused child to the Child Welfare Committee (CWC)?",
      "A private school refused 25% EWS admission under the RTE Act—what is the remedy?",
      "How can a citizen legally stop a scheduled child marriage immediately?",
    ],
    recommendedFlows: ["civic_rti_draft"],
  },
  {
    id: "civil",
    name: "Simple Civil, Consumer & Everyday Cases",
    shortName: "Civil & Consumer",
    subtitle: "Consumer Protection Act 2019 & e-Daakhil, RTI Section 6(1), Landlord-Tenant Deposits, Unpaid Wages, BNS Basics & Cyber 1930",
    keyActs: "Consumer Protection Act 2019 · RTI Act 2005 · Transfer of Property Act · Code on Wages · BNS / BNSS 2023",
    helplineBanner: {
      title: "Citizen Consumer, Cyber Fraud & Amicable Settlement Helplines",
      numbers: [
        { label: "Cybercrime Fraud", number: "1930", note: "Golden Hour UPI / Bank Freeze" },
        { label: "Consumer Helpline", number: "1915", note: "National Consumer Grievance" },
        { label: "Lok Adalat / NALSA", number: "15100", note: "Zero-Fee Mediation" },
      ],
    },
    quickQuestions: [
      "How do I file a consumer complaint online on e-Daakhil for a defective product?",
      "How do I draft an RTI Section 6(1) application and what if no reply arrives in 30 days?",
      "My landlord is refusing to return my security deposit—what are my legal rights?",
      "I faced a UPI scam—how do I report on 1930 and file a Zero FIR under BNSS?",
    ],
    recommendedFlows: ["consumer_legal_notice", "civic_rti_draft"],
  },
];

export const JUDICIARY_HIERARCHY = [
  {
    tier: "01",
    court: "Supreme Court of India",
    jurisdiction: "Apex Constitutional Court · Art. 32 Fundamental Rights Writs · Final Appellate Court · Binding law across India (Art. 141)",
    location: "New Delhi",
  },
  {
    tier: "02",
    court: "High Courts (25 Across India)",
    jurisdiction: "Art. 226 Writs (Fundamental + Statutory Rights) · Art. 227 Superintendence over State Courts · Appeals & PILs",
    location: "State / UT Capitals",
  },
  {
    tier: "03",
    court: "District & Sessions Courts / Specialized Tribunals",
    jurisdiction: "District Judge (Civil), Sessions Judge (Criminal), Family Courts, Cooperative Appellate Tribunals & Consumer Commissions",
    location: "Every District HQ",
  },
  {
    tier: "04",
    court: "Civil Judge & Judicial Magistrate Courts (JMFC)",
    jurisdiction: "Everyday civil recovery, injunctions, landlord-tenant suits, PWDVA protection orders, and criminal trials",
    location: "District / Taluka",
  },
  {
    tier: "05",
    court: "Gram Nyayalayas & Lok Adalats",
    jurisdiction: "Mobile rural grassroots courts & zero-fee binding compromise settlements (full refund of court fee, no appeal delay)",
    location: "Block / Village Level",
  },
];

export const FIVE_WRITS = [
  {
    name: "Habeas Corpus",
    latin: "To have the body",
    use: "Orders immediate production & release of any person illegally detained by police or private individuals.",
  },
  {
    name: "Mandamus",
    latin: "We command",
    use: "Commands a public official, Registrar, or government department to perform a mandatory statutory duty.",
  },
  {
    name: "Prohibition",
    latin: "To forbid",
    use: "Stops a lower court or tribunal from continuing proceedings beyond its lawful jurisdiction.",
  },
  {
    name: "Certiorari",
    latin: "To be certified",
    use: "Quashes an illegal, biased, or jurisdictionally invalid order already passed by a lower court or tribunal.",
  },
  {
    name: "Quo Warranto",
    latin: "By what authority",
    use: "Questions an unqualified individual's legal right to hold a public or statutory office.",
  },
];

export const LANGUAGES: Array<{ code: LanguageCode; label: string; native: string }> = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
];

export interface UiStrings {
  brandSub: string;
  navPortals: string;
  navChat: string;
  navFlows: string;
  navCases: string;
  navBookmarks: string;
  signInBtn: string;
  guestLabel: string;
  askPlaceholder: string;
  sendBtn: string;
  searchCasesPlaceholder: string;
  startFlowBtn: string;
  askAiBtn: string;
  welcomeGreeting: string;
  disclaimer: string;
}

export const UI_I18N: Record<LanguageCode, UiStrings> = {
  en: {
    brandSub: "Bridge to Justice",
    navPortals: "Legal Portals",
    navChat: "AI Helpdesk",
    navFlows: "Guided Flows",
    navCases: "AI Case Search",
    navBookmarks: "Saved Library",
    signInBtn: "Sign In / Save",
    guestLabel: "Guest Citizen",
    askPlaceholder: "Ask about cooperative bylaws, voting rights, RTI, Article 21, POSH, POCSO, or consumer claims...",
    sendBtn: "Send",
    searchCasesPlaceholder: "Describe your legal situation in plain language (e.g., cooperative board cancelled my membership without notice)...",
    startFlowBtn: "Start Guided Flow",
    askAiBtn: "Ask AI About This",
    welcomeGreeting: "Namaste! Welcome to NyayaSetu AI — your multilingual Indian Civic & Cooperative Legal Helpdesk. Choose any of the 5 portals or type your question below.",
    disclaimer: "Informational civic guidance based on Indian statutes & precedents — for formal court representation, consult a licensed Advocate or NALSA Free Legal Aid (15100).",
  },
  hi: {
    brandSub: "न्याय का सेतु",
    navPortals: "कानूनी पोर्टल",
    navChat: "AI हेल्पडेस्क",
    navFlows: "गाइडेड प्रक्रिया",
    navCases: "AI केस खोज",
    navBookmarks: "सहेजे गए रिकॉर्ड",
    signInBtn: "साइन इन / सेव",
    guestLabel: "अतिथि नागरिक",
    askPlaceholder: "सहकारी उपनियम, मतदान अधिकार, RTI, अनुच्छेद 21, POSH, POCSO या उपभोक्ता अधिकार के बारे में पूछें...",
    sendBtn: "भेजें",
    searchCasesPlaceholder: "अपनी कानूनी समस्या सरल भाषा में लिखें (जैसे: बिना नोटिस सदस्यता रद्द करना)...",
    startFlowBtn: "प्रक्रिया शुरू करें",
    askAiBtn: "AI से पूछें",
    welcomeGreeting: "नमस्ते! न्यायसेतु AI में आपका स्वागत है — भारतीय संविधान, कानून और सहकारी शासन के लिए आपका बहुभाषी हेल्पडेस्क।",
    disclaimer: "यह भारतीय कानूनों पर आधारित नागरिक जानकारी है — निःशुल्क अधिवक्ता के लिए NALSA हेल्पलाइन 15100 पर संपर्क करें।",
  },
  pa: {
    brandSub: "ਨਿਆਂ ਦਾ ਪੁਲ",
    navPortals: "ਕਾਨੂੰਨੀ ਪੋਰਟਲ",
    navChat: "AI ਹੈਲਪਡੈਸਕ",
    navFlows: "ਗਾਈਡਡ ਪ੍ਰਕਿਰਿਆ",
    navCases: "AI ਕੇਸ ਖੋਜ",
    navBookmarks: "ਸੰਭਾਲੇ ਰਿਕਾਰਡ",
    signInBtn: "ਸਾਈਨ ਇਨ / ਸੇਵ",
    guestLabel: "ਮਹਿਮਾਨ ਨਾਗਰਿਕ",
    askPlaceholder: "ਸਹਿਕਾਰੀ ਨਿਯਮ, ਵੋਟ ਅਧਿਕਾਰ, RTI, ਸੰਵਿਧਾਨ, POSH ਜਾਂ ਖਪਤਕਾਰ ਕੇਸ ਬਾਰੇ ਪੁੱਛੋ...",
    sendBtn: "ਭੇਜੋ",
    searchCasesPlaceholder: "ਆਪਣੀ ਕਾਨੂੰਨੀ ਸਥਿਤੀ ਸਰਲ ਭਾਸ਼ਾ ਵਿੱਚ ਲਿਖੋ...",
    startFlowBtn: "ਪ੍ਰਕਿਰਿਆ ਸ਼ੁਰੂ ਕਰੋ",
    askAiBtn: "AI ਨੂੰ ਪੁੱਛੋ",
    welcomeGreeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਨਿਆਂਸੇਤੂ AI ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ — ਸਹਿਕਾਰੀ ਅਤੇ ਕਾਨੂੰਨੀ ਸਹਾਇਤਾ ਪੋਰਟਲ।",
    disclaimer: "ਇਹ ਭਾਰਤੀ ਕਾਨੂੰਨਾਂ ਬਾਰੇ ਜਾਣਕਾਰੀ ਹੈ — ਮੁਫ਼ਤ ਕਾਨੂੰਨੀ ਸਹਾਇਤਾ ਲਈ NALSA 15100 ਤੇ ਕਾਲ ਕਰੋ।",
  },
  mr: {
    brandSub: "न्यायाचा सेतू",
    navPortals: "कायदेशीर पोर्टल",
    navChat: "AI हेल्पडेस्क",
    navFlows: "मार्गदर्शित प्रक्रिया",
    navCases: "AI केस शोध",
    navBookmarks: "जतन केलेले",
    signInBtn: "साइन इन / सेव्ह",
    guestLabel: "अतिथी नागरिक",
    askPlaceholder: "सहकारी उपविधी, मतदान हक्क, RTI, संविधान, POSH किंवा ग्राहक तक्रारीबद्दल विचारा...",
    sendBtn: "पाठवा",
    searchCasesPlaceholder: "तुमची कायदेशीर अडचण सोप्या भाषेत लिहा...",
    startFlowBtn: "प्रक्रिया सुरू करा",
    askAiBtn: "AI ला विचारा",
    welcomeGreeting: "नमस्कार! न्यायसेतू AI मध्ये स्वागत आहे — भारतीय संविधान व सहकारी कायदा सहाय्य केंद्र.",
    disclaimer: "ही भारतीय कायद्यांवर आधारित मार्गदर्शक माहिती आहे — मोफत कायदेशीर मदतीसाठी NALSA 15100 वर संपर्क साधा.",
  },
  ta: {
    brandSub: "நீதிக்கான பாலம்",
    navPortals: "சட்டப் பிரிவுகள்",
    navChat: "AI உதவி மையம்",
    navFlows: "வழிகாட்டி முறை",
    navCases: "AI வழக்கு தேடல்",
    navBookmarks: "சேமித்தவை",
    signInBtn: "உள்நுழை / சேமி",
    guestLabel: "விருந்தினர் குடிமகன்",
    askPlaceholder: "கூட்டுறவு விதிகள், வாக்குரிமை, RTI, அரசியலமைப்பு, POSH அல்லது நுகர்வோர் உரிமைகள் குறித்து கேளுங்கள்...",
    sendBtn: "அனுப்பு",
    searchCasesPlaceholder: "உங்கள் சட்டப் பிரச்சினையை எளிய மொழியில் தேடுங்கள்...",
    startFlowBtn: "வழிகாட்டியைத் தொடங்கு",
    askAiBtn: "AI-யிடம் கேளுங்கள்",
    welcomeGreeting: "வணக்கம்! நியாயசேது AI-க்கு வரவேற்கிறோம் — இந்திய சட்டம் மற்றும் கூட்டுறவு வழிகாட்டி மையம்.",
    disclaimer: "இது இந்திய சட்டங்களின் அடிப்படையிலான தகவல் — இலவச சட்ட உதவிக்கு NALSA 15100 ஐ அழைக்கவும்.",
  },
  te: {
    brandSub: "న్యాయ వారధి",
    navPortals: "చట్టపరమైన పోర్టల్స్",
    navChat: "AI హెల్ప్‌డెస్క్",
    navFlows: "గైడెడ్ విధానం",
    navCases: "AI కేసు శోధన",
    navBookmarks: "సేవ్ చేసినవి",
    signInBtn: "సైన్ ఇన్ / సేవ్",
    guestLabel: "అతిథి పౌరుడు",
    askPlaceholder: "సహకార నియమాలు, ఓటు హక్కు, RTI, రాజ్యాంగం, POSH లేదా వినియోగదారు హక్కుల గురించి అడగండి...",
    sendBtn: "పంపు",
    searchCasesPlaceholder: "మీ చట్టపరమైన సమస్యను సాధారణ భాషలో వెతకండి...",
    startFlowBtn: "విధానం ప్రారంభించండి",
    askAiBtn: "AI ని అడగండి",
    welcomeGreeting: "నమస్కారం! న్యాయసేతు AI కు స్వాగతం — భారత పౌర మరియు సహకార న్యాయ సహాయ కేంద్రం.",
    disclaimer: "ఇది భారత చట్టాలపై సమాచారం — ఉచిత న్యాయ సహాయం కోసం NALSA 15100 కు కాల్ చేయండి.",
  },
  bn: {
    brandSub: "ন্যায়ের সেতু",
    navPortals: "আইনি পোর্টাল",
    navChat: "AI হেল্পডেস্ক",
    navFlows: "ধাপে ধাপে নির্দেশিকা",
    navCases: "AI মামলা অনুসন্ধান",
    navBookmarks: "সংরক্ষিত তালিকা",
    signInBtn: "সাইন ইন / সেভ",
    guestLabel: "অতিথি নাগরিক",
    askPlaceholder: "সমবায় উপবিধি, ভোটাধিকার, RTI, সংবিধান, POSH বা ভোক্তা অধিকার সম্পর্কে জিজ্ঞাসা করুন...",
    sendBtn: "পাঠান",
    searchCasesPlaceholder: "সহজ ভাষায় আপনার আইনি সমস্যা খুঁজুন...",
    startFlowBtn: "প্রক্রিয়া শুরু করুন",
    askAiBtn: "AI-কে জিজ্ঞাসা করুন",
    welcomeGreeting: "নমস্কার! ন্যায়সেতু AI-তে স্বাগতম — ভারতীয় নাগরিক ও সমবায় আইনি সহায়তা কেন্দ্র।",
    disclaimer: "এটি ভারতীয় আইনের ওপর ভিত্তি করে তথ্য — বিনামূল্যে আইনি সহায়তার জন্য NALSA 15100 নম্বরে কল করুন।",
  },
  gu: {
    brandSub: "ન્યાયનો સેતુ",
    navPortals: "કાયદાકીય પોર્ટલ",
    navChat: "AI હેલ્પડેસ્ક",
    navFlows: "માર્ગદર્શિત પ્રક્રિયા",
    navCases: "AI કેસ શોધ",
    navBookmarks: "સાચવેલ રેકોર્ડ",
    signInBtn: "સાઇન ઇન / સેવ",
    guestLabel: "અતિથિ નાગરિક",
    askPlaceholder: "સહકારી પેટા-નિયમો, મતદાન અધિકાર, RTI, બંધારણ, POSH અથવા ગ્રાહક હક્કો વિશે પૂછો...",
    sendBtn: "મોકલો",
    searchCasesPlaceholder: "તમારી કાયદાકીય બાબત સરળ ભાષામાં શોધો...",
    startFlowBtn: "પ્રક્રિયા શરૂ કરો",
    askAiBtn: "AI ને પૂછો",
    welcomeGreeting: "નમસ્તે! ન્યાયસેતુ AI માં આપનું સ્વાગત છે — ભારતીય નાગરિક અને સહકારી કાયદાકીય હેલ્પડેસ્ક.",
    disclaimer: "આ ભારતીય કાયદાઓ આધારિત માહિતી છે — મફત કાયદાકીય સહાય માટે NALSA 15100 પર સંપર્ક કરો.",
  },
};
