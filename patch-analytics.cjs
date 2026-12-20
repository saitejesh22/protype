const fs = require("fs");
const file = "src/components/AnalyticsView.tsx";
let s = fs.readFileSync(file, "utf8");

s = s.replace(
  'import { Stats, Incident } from "../types";',
  'import { Stats, Incident } from "../types";\nimport { useLanguage } from "../utils/LanguageContext";'
);

s = s.replace(
  'export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ stats, incidents }) => {\n  const total = incidents.length || 1;',
`export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ stats, incidents }) => {
  const { language } = useLanguage();

  const translations = {
    en: {
      title: "Emergency Tactical Intelligence & Incident Analytics",
      subtitle: "Real-time aggregate data synthesized from continuous radio monitoring channels.",
      samples: "TOTAL SAMPLES:", sos: "SOS RATIO:",
      classification: "Incidents by Classification", frequency: "Frequency",
      noTypes: "No incident types recorded yet.",
      severity: "Severity Tier Proportions", triage: "Triage Tier",
      critical: "Critical", high: "High", medium: "Medium", low: "Low",
      total: "% of total", priority: "Priority Score Ranges (0 - 100)",
      priorityCritical: "Critical (85-100)", priorityHigh: "High (65-84)",
      priorityMedium: "Medium (40-64)", priorityLow: "Low (<40)",
      resources: "Emergency Agency Dispatch Demands",
      dispatches: "dispatches", noResources: "No resources dispatched yet."
    },
    te: {
      title: "అత్యవసర వ్యూహాత్మక సమాచారం మరియు సంఘటనల విశ్లేషణ",
      subtitle: "నిరంతర రేడియో పర్యవేక్షణ ద్వారా సేకరించిన ప్రత్యక్ష సమాచారం.",
      samples: "మొత్తం నమూనాలు:", sos: "SOS నిష్పత్తి:",
      classification: "వర్గీకరణ ప్రకారం సంఘటనలు", frequency: "పౌనఃపున్యం",
      noTypes: "ఇంకా సంఘటన రకాలు నమోదు కాలేదు.",
      severity: "తీవ్రత స్థాయిల పంపిణీ", triage: "ప్రాధాన్యత స్థాయి",
      critical: "అత్యంత క్లిష్టమైన", high: "అధిక", medium: "మధ్యస్థ", low: "తక్కువ",
      total: "మొత్తంలో", priority: "ప్రాధాన్యత స్కోరు పరిధులు (0 - 100)",
      priorityCritical: "అత్యంత క్లిష్టమైన (85-100)", priorityHigh: "అధిక (65-84)",
      priorityMedium: "మధ్యస్థ (40-64)", priorityLow: "తక్కువ (<40)",
      resources: "అత్యవసర సేవల వనరుల అవసరాలు",
      dispatches: "పంపింపులు", noResources: "ఇంకా వనరులు పంపించబడలేదు."
    },
    hi: {
      title: "आपातकालीन सामरिक जानकारी और घटना विश्लेषण",
      subtitle: "निरंतर रेडियो निगरानी से प्राप्त वास्तविक समय का समेकित डेटा।",
      samples: "कुल नमूने:", sos: "SOS अनुपात:",
      classification: "वर्गीकरण के अनुसार घटनाएँ", frequency: "आवृत्ति",
      noTypes: "अभी तक कोई घटना प्रकार दर्ज नहीं हुआ है।",
      severity: "गंभीरता स्तर वितरण", triage: "प्राथमिकता स्तर",
      critical: "अत्यंत गंभीर", high: "उच्च", medium: "मध्यम", low: "कम",
      total: "कुल का", priority: "प्राथमिकता स्कोर सीमा (0 - 100)",
      priorityCritical: "अत्यंत गंभीर (85-100)", priorityHigh: "उच्च (65-84)",
      priorityMedium: "मध्यम (40-64)", priorityLow: "कम (<40)",
      resources: "आपातकालीन एजेंसी संसाधन आवश्यकताएँ",
      dispatches: "भेजे गए", noResources: "अभी तक कोई संसाधन नहीं भेजा गया है।"
    }
  };

  const t = translations[language];
  const total = incidents.length || 1;`
);

const replacements = [
  ['"Critical (85-100)":', '[t.priorityCritical]:'],
  ['"High (65-84)":', '[t.priorityHigh]:'],
  ['"Medium (40-64)":', '[t.priorityMedium]:'],
  ['"Low (<40)":', '[t.priorityLow]:'],
  ['<span>Emergency Tactical Intelligence & Incident Analytics</span>', '<span>{t.title}</span>'],
  ['Real-time aggregate data synthesized from continuous radio monitoring channels.', '{t.subtitle}'],
  ['TOTAL SAMPLES: ', '{t.samples} '],
  ['SOS RATIO: ', '{t.sos} '],
  ['<span>Incidents by Classification</span>', '<span>{t.classification}</span>'],
  ['<span className="text-slate-500">Frequency</span>', '<span className="text-slate-500">{t.frequency}</span>'],
  ['No incident types recorded yet.', '{t.noTypes}'],
  ['<span>Severity Tier Proportions</span>', '<span>{t.severity}</span>'],
  ['<span className="text-slate-500">Triage Tier</span>', '<span className="text-slate-500">{t.triage}</span>'],
  ['>Critical</span>', '>{t.critical}</span>'],
  ['>High</span>', '>{t.high}</span>'],
  ['>Medium</span>', '>{t.medium}</span>'],
  ['>Low</span>', '>{t.low}</span>'],
  ['% of total', '{t.total}'],
  ['<span>Priority Score Ranges (0 - 100)</span>', '<span>{t.priority}</span>'],
  ['<span>Emergency Agency Dispatch Demands</span>', '<span>{t.resources}</span>'],
  ['{count} dispatches', '{count} {t.dispatches}'],
  ['No resources dispatched yet.', '{t.noResources}']
];

for (const [from, to] of replacements) {
  if (s.includes(from)) {
    s = s.replace(from, to);
    console.log("PATCHED:", from);
  } else {
    console.log("CHECK:", from);
  }
}

fs.writeFileSync(file, s, "utf8");
