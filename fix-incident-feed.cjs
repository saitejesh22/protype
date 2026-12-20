const fs = require("fs");
const file = "src/components/IncidentFeed.tsx";
let s = fs.readFileSync(file, "utf8");

const fixes = [
  [/>(\s*)Priority(\s*)<\/button>/, '>{t.priority}</button>'],
  [/>(\s*)Recent(\s*)<\/button>/, '>{t.recent}</button>'],
  [/> (\s*)Show All(\s*)<\/button>/, '>{t.showAll}</button>'],
  [/>View All Incidents<\/button>/, '>{t.viewAll}</button>'],
  [/(\+\{inc\.department_reports\.length - 2\}) depts/, '$1 {t.departments}'],
  [/(\+\{inc\.resources_required\.length - 3\}) more/, '$1 {t.more}'],
  [/(\{ackedDeptsCount\}\/\{totalDeptsCount\}) depts ack/, '$1 {t.acknowledged}'],
  [/>\s*Acknowledge\s*<\/button>/, '>{t.acknowledge}</button>']
];

for (const [pattern, replacement] of fixes) {
  if (pattern.test(s)) {
    s = s.replace(pattern, replacement);
    console.log("PATCHED:", pattern.toString());
  } else {
    console.log("CHECK MANUALLY:", pattern.toString());
  }
}

fs.writeFileSync(file, s, "utf8");
