const fs = require("fs");
const file = "src/components/IncidentFeed.tsx";
let s = fs.readFileSync(file, "utf8");

if (!s.includes('import { useLanguage } from "../utils/LanguageContext";')) {
  s = s.replace(
    'import { Incident } from "../types";',
    'import { Incident } from "../types";\nimport { useLanguage } from "../utils/LanguageContext";'
  );
}

const anchor = '  const [sortBy, setSortBy] = useState<"priority" | "time">("priority");';

const dictionary = `
  const { language } = useLanguage();

  const labels = {
    en: {
      title: "Active Incident Stream", records: "Records", sort: "Sort:",
      priority: "Priority", recent: "Recent", section: "Section",
      showAll: "Show All", empty: "No incidents currently in the",
      viewAll: "View All Incidents", affected: "affected", injured: "injured",
      reported: "Reported:", departments: "depts", more: "more",
      progress: "Progress:", acknowledged: "depts ack", source: "Source:",
      acknowledge: "Acknowledge"
    },
    te: {
      title: "క్రియాశీల సంఘటనల సమాచారం", records: "రికార్డులు", sort: "క్రమం:",
      priority: "ప్రాధాన్యత", recent: "ఇటీవలి", section: "విభాగం",
      showAll: "అన్నీ చూపించు", empty: "ప్రస్తుతం సంఘటనలు లేవు:",
      viewAll: "అన్ని సంఘటనలు చూడండి", affected: "ప్రభావితులు", injured: "గాయపడినవారు",
      reported: "నివేదించినవి:", departments: "శాఖలు", more: "మరిన్ని",
      progress: "పురోగతి:", acknowledged: "శాఖల అంగీకారం", source: "మూలం:",
      acknowledge: "అంగీకరించు"
    },
    hi: {
      title: "सक्रिय घटना सूची", records: "रिकॉर्ड", sort: "क्रम:",
      priority: "प्राथमिकता", recent: "हालिया", section: "अनुभाग",
      showAll: "सभी दिखाएं", empty: "वर्तमान में कोई घटना नहीं है:",
      viewAll: "सभी घटनाएं देखें", affected: "प्रभावित", injured: "घायल",
      reported: "रिपोर्ट किया:", departments: "विभाग", more: "और",
      progress: "प्रगति:", acknowledged: "विभाग स्वीकृत", source: "स्रोत:",
      acknowledge: "स्वीकार करें"
    }
  };

  const t = labels[language];
`;

if (!s.includes("const labels = {")) {
  if (!s.includes(anchor)) throw new Error("Could not find sortBy anchor.");
  s = s.replace(anchor, anchor + "\n" + dictionary);
}

const replacements = [
  ['<span>Active Incident Stream</span>', '<span>{t.title}</span>'],
  ['({incidents.length} Records)', '({incidents.length} {t.records})'],
  ['<span>Sort:</span>', '<span>{t.sort}</span>'],
  ['>Priority</button>', '>{t.priority}</button>'],
  ['>Recent</button>', '>{t.recent}</button>'],
  ['{activeStatusFilter} Section ({sortedIncidents.length})', '{activeStatusFilter} {t.section} ({sortedIncidents.length})'],
  ['>Show All</button>', '>{t.showAll}</button>'],
  ['No incidents currently in the <strong className="text-slate-200">{activeStatusFilter}</strong> section.', '{t.empty} <strong className="text-slate-200">{activeStatusFilter}</strong>.'],
  ['>View All Incidents</button>', '>{t.viewAll}</button>'],
  ['</strong> affected', '</strong> {t.affected}'],
  ['{inc.people_injured} injured', '{inc.people_injured} {t.injured}'],
  ['>PRIORITY:</span>', '>{t.priority.toUpperCase()}:</span>'],
  ['<span>Reported:</span>', '<span>{t.reported}</span>'],
  ['} depts</span>', '} {t.departments}</span>'],
  ['} more</span>', '} {t.more}</span>'],
  ['Progress: <strong', '{t.progress} <strong'],
  ['} depts ack</span>', '} {t.acknowledged}</span>'],
  ['<span>Source: <strong', '<span>{t.source} <strong'],
  ['>Acknowledge</button>', '>{t.acknowledge}</button>']
];

for (const [from, to] of replacements) {
  if (s.includes(from)) {
    s = s.replace(from, to);
    console.log("PATCHED:", from);
  } else {
    console.log("NOT FOUND:", from);
  }
}

fs.writeFileSync(file, s, "utf8");
console.log("IncidentFeed localization patch completed.");
