const fs = require("fs");
const file = "src/components/IncidentDetailModal.tsx";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

if (!s.includes('import { useLanguage } from "../utils/LanguageContext";')) {
  s = s.replace(
    'import { Incident } from "../types";',
    'import { Incident } from "../types";\nimport { useLanguage } from "../utils/LanguageContext";'
  );
}

const translations = `
const translations = {
  en: {
    sos: "SOS CONFIRMED", priority: "PRIORITY BREAKDOWN: WHY PRIORITY",
    score: "SCORE:", standard: "Standard operational severity weighting.",
    location: "Geographic Location", confidence: "Confidence:",
    coordinates: "Coordinates pending dynamic field triangulation",
    source: "Transmission Source", callsign: "CALLSIGN",
    credibility: "Credibility:", sourceConfidence: "Source Confidence:",
    radioVerification: "Radio Verification",
    affected: "People Affected", injured: "Injured", missing: "Missing",
    fatalities: "Fatalities", response: "Response Progress", stage: "Stage",
    of: "of", complete: "Complete", timeline: "How Response Is Progressing",
    departments: "Reported to Related Departments",
    selectDepartment: "Select department to notify", reportDept: "Report Dept",
    reported: "Reported", acknowledge: "Acknowledge", dispatched: "Dispatched",
    noDepartments: "No departments notified yet.",
    resources: "Coordinated Response Units",
    noResources: "No external agencies requested.",
    transcript: "Verbatim Spoken Radio Transcript",
    audioVerified: "Audio Verified", summary: "Incident Summary:",
    multilingual: "Multilingual Operator View",
    threeLanguages: "Complete radio message in three languages",
    english: "ENGLISH", telugu: "TELUGU", hindi: "HINDI",
    englishUnavailable: "English translation unavailable.",
    teluguUnavailable: "Telugu translation unavailable.",
    hindiUnavailable: "Hindi translation unavailable.",
    verify: "AI-generated translations. Verify critical emergency instructions against the original audio and transcript.",
    workflow: "Operational Status Workflow",
    workflowDescription: "Dispatch, triage, and incident resolution tracking",
    saving: "Saving...", update: "Update Status"
  },
  te: {
    sos: "SOS నిర్ధారించబడింది", priority: "ప్రాధాన్యత విశ్లేషణ: ప్రాధాన్యత ఎందుకు",
    score: "స్కోర్:", standard: "సాధారణ కార్యాచరణ తీవ్రత ఆధారిత అంచనా.",
    location: "భౌగోళిక స్థానం", confidence: "నమ్మక స్థాయి:",
    coordinates: "స్థాన నిర్ధారణ కోసం కోఆర్డినేట్లు పెండింగ్‌లో ఉన్నాయి",
    source: "సందేశ మూలం", callsign: "కాల్‌సైన్",
    credibility: "విశ్వసనీయత:", sourceConfidence: "మూల విశ్వసనీయత:",
    radioVerification: "రేడియో ధృవీకరణ",
    affected: "ప్రభావితమైన వ్యక్తులు", injured: "గాయపడినవారు",
    missing: "కనిపించనివారు", fatalities: "మరణాలు",
    response: "సహాయక చర్యల పురోగతి", stage: "దశ", of: "లో",
    complete: "పూర్తి", timeline: "సహాయక చర్యల పురోగతి వివరాలు",
    departments: "సంబంధిత శాఖలకు నివేదించబడింది",
    selectDepartment: "తెలియజేయాల్సిన శాఖను ఎంచుకోండి",
    reportDept: "శాఖకు నివేదించండి", reported: "నివేదించబడింది",
    acknowledge: "అంగీకరించండి", dispatched: "పంపబడింది",
    noDepartments: "ఇంకా ఏ శాఖకూ సమాచారం పంపలేదు.",
    resources: "సమన్వయ స్పందన విభాగాలు",
    noResources: "బాహ్య సంస్థల సహాయం కోరలేదు.",
    transcript: "రేడియోలో మాట్లాడిన అసలు సందేశం",
    audioVerified: "ఆడియో ధృవీకరించబడింది", summary: "సంఘటన సారాంశం:",
    multilingual: "బహుభాషా ఆపరేటర్ వీక్షణ",
    threeLanguages: "మూడు భాషల్లో పూర్తి రేడియో సందేశం",
    english: "ఆంగ్లం", telugu: "తెలుగు", hindi: "హిందీ",
    englishUnavailable: "ఆంగ్ల అనువాదం అందుబాటులో లేదు.",
    teluguUnavailable: "తెలుగు అనువాదం అందుబాటులో లేదు.",
    hindiUnavailable: "హిందీ అనువాదం అందుబాటులో లేదు.",
    verify: "AI రూపొందించిన అనువాదాలు. అత్యవసర సూచనలను అసలు ఆడియోతో సరిపోల్చి నిర్ధారించండి.",
    workflow: "కార్యాచరణ స్థితి నియంత్రణ",
    workflowDescription: "పంపిణీ, ప్రాధాన్యత క్రమం మరియు సంఘటన పరిష్కార పర్యవేక్షణ",
    saving: "సేవ్ అవుతోంది...", update: "స్థితిని నవీకరించండి"
  },
  hi: {
    sos: "SOS की पुष्टि हुई", priority: "प्राथमिकता विश्लेषण: प्राथमिकता क्यों",
    score: "स्कोर:", standard: "सामान्य परिचालन गंभीरता आधारित मूल्यांकन।",
    location: "भौगोलिक स्थान", confidence: "विश्वसनीयता:",
    coordinates: "स्थान की पुष्टि के लिए निर्देशांक लंबित हैं",
    source: "संदेश का स्रोत", callsign: "कॉलसाइन",
    credibility: "विश्वसनीयता:", sourceConfidence: "स्रोत की विश्वसनीयता:",
    radioVerification: "रेडियो सत्यापन",
    affected: "प्रभावित लोग", injured: "घायल", missing: "लापता",
    fatalities: "मृत्यु", response: "प्रतिक्रिया की प्रगति",
    stage: "चरण", of: "में से", complete: "पूर्ण",
    timeline: "प्रतिक्रिया की प्रगति का विवरण",
    departments: "संबंधित विभागों को सूचित किया गया",
    selectDepartment: "सूचित करने के लिए विभाग चुनें",
    reportDept: "विभाग को रिपोर्ट करें", reported: "रिपोर्ट किया गया",
    acknowledge: "स्वीकार करें", dispatched: "भेज दिया गया",
    noDepartments: "अभी तक किसी विभाग को सूचित नहीं किया गया।",
    resources: "समन्वित प्रतिक्रिया इकाइयाँ",
    noResources: "किसी बाहरी एजेंसी से सहायता नहीं माँगी गई।",
    transcript: "रेडियो पर बोला गया मूल संदेश",
    audioVerified: "ऑडियो सत्यापित", summary: "घटना का सारांश:",
    multilingual: "बहुभाषी ऑपरेटर दृश्य",
    threeLanguages: "तीन भाषाओं में पूरा रेडियो संदेश",
    english: "अंग्रेज़ी", telugu: "तेलुगु", hindi: "हिंदी",
    englishUnavailable: "अंग्रेज़ी अनुवाद उपलब्ध नहीं है।",
    teluguUnavailable: "तेलुगु अनुवाद उपलब्ध नहीं है।",
    hindiUnavailable: "हिंदी अनुवाद उपलब्ध नहीं है।",
    verify: "AI द्वारा बनाए गए अनुवाद। महत्वपूर्ण आपातकालीन निर्देशों को मूल ऑडियो और संदेश से सत्यापित करें।",
    workflow: "परिचालन स्थिति कार्यप्रवाह",
    workflowDescription: "भेजने, प्राथमिकता निर्धारण और घटना समाधान की निगरानी",
    saving: "सहेजा जा रहा है...", update: "स्थिति अपडेट करें"
  }
};
`;

if (!s.includes("const translations = {")) {
  s = s.replace(
    "export const IncidentDetailModal:",
    translations + "\nexport const IncidentDetailModal:"
  );
}

const componentStart = s.indexOf("export const IncidentDetailModal:");
const statePosition = s.indexOf("  const [selectedStatus", componentStart);

if (componentStart < 0 || statePosition < 0) {
  throw new Error("Could not find the component state insertion point.");
}

if (!s.includes("const { language } = useLanguage();")) {
  s = s.slice(0, statePosition) +
    '  const { language } = useLanguage();\n  const t = translations[language];\n' +
    s.slice(statePosition);
}

const replacements = [
  ['                    SOS CONFIRMED', '                    {t.sos}'],
  ['PRIORITY BREAKDOWN: WHY PRIORITY {incident.priority_score}?', '{t.priority} {incident.priority_score}?'],
  ['SCORE: {incident.priority_score}', '{t.score} {incident.priority_score}'],
  ['Standard operational severity weighting.', '{t.standard}'],
  ['<span>Geographic Location</span>', '<span>{t.location}</span>'],
  ['Confidence:{" "}', '{t.confidence}{" "}'],
  ['Coordinates pending dynamic field triangulation', '{t.coordinates}'],
  ['<span>Transmission Source</span>', '<span>{t.source}</span>'],
  ['                    CALLSIGN', '                    {t.callsign}'],
  ['<span>Credibility:</span>', '<span>{t.credibility}</span>'],
  ['Source Confidence: {(incident.source_confidence * 100).toFixed(0)}% â€¢ Radio Verification', '{t.sourceConfidence} {(incident.source_confidence * 100).toFixed(0)}% • {t.radioVerification}'],
  ['People Affected</span>', '{t.affected}</span>'],
  ['>Injured</span>', '>{t.injured}</span>'],
  ['>Missing</span>', '>{t.missing}</span>'],
  ['>Fatalities</span>', '>{t.fatalities}</span>'],
  ['<span>Response Progress â€¢ Stage {currentStageIndex + 1} of {PROGRESS_STAGES.length} ({incident.status})</span>', '<span>{t.response} • {t.stage} {currentStageIndex + 1} {t.of} {PROGRESS_STAGES.length} ({incident.status})</span>'],
  ['{progressPercent}% Complete', '{progressPercent}% {t.complete}'],
  ['<span>How Response Is Progressing</span>', '<span>{t.timeline}</span>'],
  ['<span>Reported to Related Departments ({incident.department_reports?.length || 0})</span>', '<span>{t.departments} ({incident.department_reports?.length || 0})</span>'],
  ['aria-label="Select department to notify"', 'aria-label={t.selectDepartment}'],
  ['<span>Report Dept</span>', '<span>{t.reportDept}</span>'],
  ['No departments notified yet.', '{t.noDepartments}'],
  ['<span>Coordinated Response Units</span>', '<span>{t.resources}</span>'],
  ['No external agencies requested.', '{t.noResources}'],
  ['<span>Verbatim Spoken Radio Transcript</span>', '<span>{t.transcript}</span>'],
  ['                  Audio Verified', '                  {t.audioVerified}'],
  ['<strong>Incident Summary:</strong>', '<strong>{t.summary}</strong>'],
  ['                  Multilingual Operator View', '                  {t.multilingual}'],
  ['Complete radio message in three languages', '{t.threeLanguages}'],
  ['<p className="text-xs font-bold text-sky-300 mb-2">ENGLISH</p>', '<p className="text-xs font-bold text-sky-300 mb-2">{t.english}</p>'],
  ['{incident.translations?.english || "English translation unavailable."}', '{incident.translations?.english || t.englishUnavailable}'],
  ['<p className="text-xs font-bold text-emerald-300 mb-2">à°¤à±†à°²à±à°—à± (TELUGU)</p>', '<p className="text-xs font-bold text-emerald-300 mb-2">{t.telugu}</p>'],
  ['{incident.translations?.telugu || "à°¤à±†à°²à±à°—à± à°…à°¨à±à°µà°¾à°¦à°‚ à°…à°‚à°¦à±à°¬à°¾à°Ÿà±à°²à±‹ à°²à±‡à°¦à±."}', '{incident.translations?.telugu || t.teluguUnavailable}'],
  ['<p className="text-xs font-bold text-amber-300 mb-2">à¤¹à¤¿à¤¨à¥à¤¦à¥€ (HINDI)</p>', '<p className="text-xs font-bold text-amber-300 mb-2">{t.hindi}</p>'],
  ['{incident.translations?.hindi || "à¤¹à¤¿à¤‚à¤¦à¥€ à¤…à¤¨à¥à¤µà¤¾à¤¦ à¤‰à¤ªà¤²à¤¬à¥à¤§ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤"}', '{incident.translations?.hindi || t.hindiUnavailable}'],
  ['AI-generated translations. Verify critical emergency instructions against the original audio and transcript.', '{t.verify}'],
  ['                Operational Status Workflow', '                {t.workflow}'],
  ['Dispatch, triage, and incident resolution tracking', '{t.workflowDescription}'],
  ['{isSaving ? "Saving..." : "Update Status"}', '{isSaving ? t.saving : t.update}']
];

let changed = 0;
for (const [before, after] of replacements) {
  if (s.includes(before)) {
    s = s.replace(before, after);
    changed++;
  } else {
    console.log("Not found (skipped):", before.slice(0, 65));
  }
}

fs.writeFileSync(file, s, "utf8");
console.log("Localization patch complete. Replacements applied:", changed);
