const fs = require("fs");

const file = "src/components/IncidentDetailModal.tsx";
let s = fs.readFileSync(file, "utf8");

const replacements = [
  // Fix broken English dictionary placeholders
  ['standard: "{t.standard}"', 'standard: "Standard operational severity assessment."'],
  ['coordinates: "{t.coordinates}"', 'coordinates: "Coordinates pending verification."'],
  ['noDepartments: "{t.noDepartments}"', 'noDepartments: "No departments notified yet."'],
  ['noResources: "{t.noResources}"', 'noResources: "No external agencies requested."'],
  ['threeLanguages: "{t.threeLanguages}"', 'threeLanguages: "Full radio message in three languages."'],
  ['verify: "{t.verify}"', 'verify: "AI-generated translations. Verify critical emergency instructions against the original audio and transcript."'],
  ['workflowDescription: "{t.workflowDescription}"', 'workflowDescription: "Monitor dispatch, prioritization and incident resolution."'],

  // Source confidence
  ['Source Confidence: {(incident.source_confidence * 100).toFixed(0)}% • Radio Verification',
   '{t.sourceConfidence} {(incident.source_confidence * 100).toFixed(0)}% • {t.radioVerification}'],

  // Response progress heading
  ['<span>Response Progress • Stage {currentStageIndex + 1} of {PROGRESS_STAGES.length} ({incident.status})</span>',
   '<span>{t.response} • {t.stage} {currentStageIndex + 1} {t.of} {PROGRESS_STAGES.length} ({incident.status})</span>'],

  // Department buttons
  ['>Acknowledge</button>', '>{t.acknowledge}</button>'],
  ['>Dispatched</button>', '>{t.dispatched}</button>'],

  // Department progress labels
  ['<span>1. Reported</span>', '<span>1. {t.reported}</span>'],
  ['2. Acknowledged{rep.acknowledged_at ?', '{`2. ${t.acknowledge}`}{rep.acknowledged_at ?'],
  ['3. Dispatched{rep.dispatched_at ?', '{`3. ${t.dispatched}`}{rep.dispatched_at ?'],

  // Empty states
  ['<div className="text-xs text-slate-400">No departments notified yet.</div>',
   '<div className="text-xs text-slate-400">{t.noDepartments}</div>'],
  ['<span className="text-xs text-slate-500">No external agencies requested.</span>',
   '<span className="text-xs text-slate-500">{t.noResources}</span>'],

  // Translation fallbacks and verification
  ['{incident.translations?.telugu || "తెలుగు అనువాదం అందుబాటులో లేదు."}',
   '{incident.translations?.telugu || t.teluguUnavailable}'],
  ['{incident.translations?.hindi || "हिंदी अनुवाद उपलब्ध नहीं है।"}',
   '{incident.translations?.hindi || t.hindiUnavailable}'],
  ['AI-generated translations. Verify critical emergency instructions against the original audio and transcript.',
   '{t.verify}']
];

let changed = 0;

for (const [from, to] of replacements) {
  if (s.includes(from)) {
    s = s.replace(from, to);
    changed++;
  } else {
    console.log("NOT FOUND:", from);
  }
}

fs.writeFileSync(file, s, "utf8");
console.log(`Patch completed. ${changed}/${replacements.length} replacements applied.`);
