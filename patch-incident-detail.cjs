const fs = require("fs");

const file = "src/components/IncidentDetailModal.tsx";
let s = fs.readFileSync(file, "utf8");

if (!s.includes('import { useLanguage } from "../utils/LanguageContext";')) {
  s = s.replace(
    'import { Incident } from "../types";',
    'import { Incident } from "../types";\nimport { useLanguage } from "../utils/LanguageContext";'
  );
}

const marker = "export const IncidentDetailModal: React.FC<IncidentDetailModalProps> = ({";

const dictionary = `
const translations = {
  en: {
    priorityBreakdown: "PRIORITY BREAKDOWN: WHY PRIORITY",
    standardWeighting: "Standard operational severity weighting.",
    geographicLocation: "Geographic Location",
    coordinatesPending: "Coordinates pending dynamic field triangulation",
    transmissionSource: "Transmission Source",
    credibility: "Credibility:",
    peopleAffected: "People Affected",
    injured: "Injured",
    missing: "Missing",
    fatalities: "Fatalities",
    responseProgress: "Response Progress",
    stage: "Stage",
    complete: "Complete",
    timeline: "How Response Is Progressing",
    departments: "Reported to Related Departments",
    selectDepartment: "Select department to notify",
    reportDept: "Report Dept",
    noDepartments: "No departments notified yet.",
    resources: "Coordinated Response Units",
    noResources: "No external agencies requested.",
    transcript: "Verbatim Spoken Radio Transcript",
    incidentSummary: "Incident Summary:",
    multilingual: "Multilingual Operator View",
    threeLanguages: "Complete radio message in three languages",
    english: "ENGLISH",
    telugu: "TELUGU",
    hindi: "HINDI",
    englishUnavailable: "English translation unavailable.",
    teluguUnavailable: "Telugu translation unavailable.",
    hindiUnavailable: "Hindi translation unavailable.",
    verifyTranslations: "AI-generated translations. Verify critical emergency instructions against the original audio and transcript.",
    workflow: "Operational Status Workflow",
    workflowDescription: "Dispatch, triage, and incident resolution tracking",
    saving: "Saving...",
    updateStatus: "Update Status",
    acknowledge: "Acknowledge",
    dispatched: "Dispatched",
    reported: "Reported",
    audioVerified: "Audio Verified",
    sourceConfidence: "Source Confidence",
    radioVerification: "Radio Verification",
    callsign: "CALLSIGN",
    priorityScore: "SCORE:"
  },
  te: {
    priorityBreakdown: "ప్రాధాన్యత విశ్లేషణ: ప్రాధాన్యత ఎందుకు",
    standardWeighting: "సాధారణ కార్యాచరణ తీవ్రత ఆధారిత అంచనా.",
    geographicLocation: "భౌగోళిక స్థానం",
    coordinatesPending: "స్థాన నిర్ధారణ కోసం కోఆర్డినేట్లు వేచి ఉన్నాయి",
    transmissionSource: "సందేశ మూలం",
    credibility: "విశ్వసనీయత:",
    peopleAffected: "ప్రభావితమైన వ్యక్తులు",
    injured: "గాయపడినవారు",
    missing: "కనిపించనివారు",
    fatalities: "మరణించినవారు",
    responseProgress: "సహాయక చర్యల పురోగతి",
    stage: "దశ",
    complete: "పూర్తి",
    timeline: "సహాయక చర్యల పురోగతి వివరాలు",
    departments: "సంబంధిత శాఖలకు నివేదించబడింది",
    selectDepartment: "సమాచారం పంపాల్సిన శాఖను ఎంచుకోండి",
    reportDept: "శాఖకు నివేదించండి",
    noDepartments: "ఇంకా ఏ శాఖకు సమాచారం పంపలేదు.",
    resources: "సమన్వయ స్పందన విభాగాలు",
    noResources: "బాహ్య సంస్థల సహాయం కోరలేదు.",
    transcript: "రేడియోలో మాట్లాడిన అసలు సందేశం",
    incidentSummary: "సంఘటన సారాంశం:",
    multilingual: "బహుభాషా ఆపరేటర్ వీక్షణ",
    threeLanguages: "రేడియో సందేశం మూడు భాషల్లో",
    english: "ఆంగ్లం",
    telugu: "తెలుగు",
    hindi: "హిందీ",
    englishUnavailable: "ఆంగ్ల అనువాదం అందుబాటులో లేదు.",
    teluguUnavailable: "తెలుగు అనువాదం అందుబాటులో లేదు.",
    hindiUnavailable: "హిందీ అనువాదం అందుబాటులో లేదు.",
    verifyTranslations: "AI రూపొందించిన అనువాదాలు. అత్యవసర సూచనలను అసలు ఆడియో మరియు సందేశంతో సరిపోల్చి నిర్ధారించండి.",
    workflow: "కార్యాచరణ స్థితి నియంత్రణ",
    workflowDescription: "పంపిణీ, ప్రాధాన్యత క్రమం మరియు సంఘటన పరిష్కార పర్యవేక్షణ",
    saving: "సేవ్ అవుతోంది...",
    updateStatus: "స్థితిని నవీకరించండి",
    acknowledge: "అంగీకరించండి",
    dispatched: "పంపించబడింది",
    reported: "నివేదించబడింది",
    audioVerified: "ఆడియో ధృవీకరించబడింది",
    sourceConfidence: "మూల విశ్వసనీయత",
    radioVerification: "రేడియో ధృవీకరణ",
    callsign: "కాల్‌సైన్",
    priorityScore: "స్కోర్:"
  },
  hi: {
    priorityBreakdown: "प्राथमिकता विश्लेषण: प्राथमिकता क्यों",
    standardWeighting: "सामान्य परिचालन गंभीरता आधारित मूल्यांकन।",
    geographicLocation: "भौगोलिक स्थान",
    coordinatesPending: "स्थान निर्धारण के लिए निर्देशांक लंबित हैं",
    transmissionSource: "संदेश का स्रोत",
    credibility: "विश्वसनीयता:",
    peopleAffected: "प्रभावित लोग",
    injured: "घायल",
    missing: "लापता",
    fatalities: "मृत्यु",
    responseProgress: "प्रतिक्रिया की प्रगति",
    stage: "चरण",
    complete: "पूर्ण",
    timeline: "प्रतिक्रिया की प्रगति का विवरण",
    departments: "संबंधित विभागों को सूचित किया गया",
    selectDepartment: "सूचित करने के लिए विभाग चुनें",
    reportDept: "विभाग को सूचित करें",
    noDepartments: "अभी तक किसी विभाग को सूचित नहीं किया गया।",
    resources: "समन्वित प्रतिक्रिया इकाइयाँ",
    noResources: "किसी बाहरी एजेंसी से सहायता नहीं मांगी गई।",
    transcript: "रेडियो पर बोले गए मूल संदेश का प्रतिलेख",
    incidentSummary: "घटना का सारांश:",
    multilingual: "बहुभाषी ऑपरेटर दृश्य",
    threeLanguages: "पूरा रेडियो संदेश तीन भाषाओं में",
    english: "अंग्रेज़ी",
    telugu: "तेलुगु",
    hindi: "हिंदी",
    englishUnavailable: "अंग्रेज़ी अनुवाद उपलब्ध नहीं है।",
    teluguUnavailable: "तेलुगु अनुवाद उपलब्ध नहीं है।",
    hindiUnavailable: "हिंदी अनुवाद उपलब्ध नहीं है।",
    verifyTranslations: "AI द्वारा तैयार अनुवाद। महत्वपूर्ण आपातकालीन निर्देशों को मूल ऑडियो और प्रतिलेख से सत्यापित करें।",
    workflow: "परिचालन स्थिति नियंत्रण",
    workflowDescription: "भेजने, प्राथमिकता निर्धारण और घटना समाधान की निगरानी",
    saving: "सहेजा जा रहा है...",
    updateStatus: "स्थिति अपडेट करें",
    acknowledge: "स्वीकार करें",
    dispatched: "भेजा गया",
    reported: "सूचित किया गया",
    audioVerified: "ऑडियो सत्यापित",
    sourceConfidence: "स्रोत विश्वसनीयता",
    radioVerification: "रेडियो सत्यापन",
    callsign: "कॉलसाइन",
    priorityScore: "स्कोर:"
  }
};

`;

if (!s.includes("const translations = {")) {
  if (!s.includes(marker)) throw new Error("Component marker not found.");
  s = s.replace(marker, dictionary + marker);
}

if (!s.includes("const { language } = useLanguage();")) {
  s = s.replace(
    "}) => {\\n  const [selectedStatus",
    "}) => {\\n  const { language } = useLanguage();\\n  const t = translations[language];\\n  const [selectedStatus"
  );
}

const replacements = [
  ['<span>PRIORITY BREAKDOWN: WHY PRIORITY {incident.priority_score}?</span>', '<span>{t.priorityBreakdown} {incident.priority_score}?</span>'],
  ['Standard operational severity weighting.', '{t.standardWeighting}'],
  ['<span>Geographic Location</span>', '<span>{t.geographicLocation}</span>'],
  ['Coordinates pending dynamic field triangulation', '{t.coordinatesPending}'],
  ['<span>Transmission Source</span>', '<span>{t.transmissionSource}</span>'],
  ['<span>Credibility:</span>', '<span>{t.credibility}</span>'],
  ['People Affected</span>', '{t.peopleAffected}</span>'],
  ['>Injured</span>', '>{t.injured}</span>'],
  ['>Missing</span>', '>{t.missing}</span>'],
  ['>Fatalities</span>', '>{t.fatalities}</span>'],
  ['Response Progress • Stage', '{t.responseProgress} • {t.stage}'],
  ['>How Response Is Progressing</span>', '>{t.timeline}</span>'],
  ['Reported to Related Departments (', '{t.departments} ('],
  ['aria-label="Select department to notify"', 'aria-label={t.selectDepartment}'],
  ['<span>Report Dept</span>', '<span>{t.reportDept}</span>'],
  ['No departments notified yet.', '{t.noDepartments}'],
  ['<span>Coordinated Response Units</span>', '<span>{t.resources}</span>'],
  ['No external agencies requested.', '{t.noResources}'],
  ['<span>Verbatim Spoken Radio Transcript</span>', '<span>{t.transcript}</span>'],
  ['<strong>Incident Summary:</strong>', '<strong>{t.incidentSummary}</strong>'],
  ['Multilingual Operator View', '{t.multilingual}'],
  ['Complete radio message in three languages', '{t.threeLanguages}'],
  ['>ENGLISH</p>', '>{t.english.toUpperCase()}</p>'],
  ['>à°¤à±†à°²à±à°—à± (TELUGU)</p>', '>{t.telugu.toUpperCase()}</p>'],
  ['>à¤¹à¤¿à¤¨à¥à¤¦à¥€ (HINDI)</p>', '>{t.hindi.toUpperCase()}</p>'],
  ['"English translation unavailable."', 't.englishUnavailable'],
  ['"à°¤à±†à°²à±à°—à± à°…à°¨à±à°µà°¾à°¦à°‚ à°…à°‚à°¦à±à°¬à°¾à°Ÿà±à°²à±‹ à°²à±‡à°¦à±."', 't.teluguUnavailable'],
  ['"à¤¹à¤¿à¤‚à¤¦à¥€ à¤…à¤¨à¥à¤µà¤¾à¤¦ à¤‰à¤ªà¤²à¤¬à¥à¤§ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤"', 't.hindiUnavailable'],
  ['AI-generated translations. Verify critical emergency instructions against the original audio and transcript.', '{t.verifyTranslations}'],
  ['Operational Status Workflow', '{t.workflow}'],
  ['Dispatch, triage, and incident resolution tracking', '{t.workflowDescription}'],
  ['isSaving ? "Saving..." : "Update Status"', 'isSaving ? t.saving : t.updateStatus']
];

for (const [from, to] of replacements) {
  if (s.includes(from)) {
    s = s.replace(from, to);
    console.log("PATCHED:", from.slice(0, 65));
  } else {
    console.log("NOT FOUND:", from.slice(0, 65));
  }
}

s = s.replace('â€”', '—').replace('â€¢', '•');

fs.writeFileSync(file, s, "utf8");
console.log("IncidentDetailModal localization patch finished.");
