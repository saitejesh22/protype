const fs = require("fs");
const file = "src/components/LiveAudioPanel.tsx";
let s = fs.readFileSync(file, "utf8");

const replacements = [
  [
    /isListening\s*\?\s*audioMetrics\?\.state\s*\|\|\s*"LISTENING"\s*:\s*"STANDBY"/,
    'isListening ? audioMetrics?.state || t.active : t.standby'
  ],
  [
    /DISPATCHING\.\.\./,
    '{t.dispatching}'
  ],
  [
    /<p className="text-xs text-slate-400 font-mono">\s*Continuous Verbatim Audio[\s\S]*?<\/p>/,
    '<p className="text-xs text-slate-400 font-mono">{t.subtitle}</p>'
  ],
  [
    /<span>\s*Browser Speech Recognition API is unavailable here\.\s*Use Chrome\/Edge for live microphone transcription,\s*or enter calls manually below\.\s*<\/span>/,
    '<span>{t.warning}</span>'
  ],
  [
    /isListening\s*\?\s*audioMetrics\?\.inTransmission\s*\?\s*"VOICE DETECTED[^"]*"\s*:\s*"AUDIO STREAM ACTIVE[^"]*"\s*:\s*"MICROPHONE STANDBY"/,
    'isListening ? audioMetrics?.inTransmission ? t.voice : t.active : t.standby'
  ],
  [
    /Dispatch Now/,
    '{t.dispatch}'
  ],
  [
    />\s*Speech recognition language\s*<\/label>/,
    '>{t.speechLanguage}</label>'
  ]
];

for (const [pattern, replacement] of replacements) {
  if (!pattern.test(s)) {
    console.log("NOT FOUND:", pattern.toString());
  } else {
    s = s.replace(pattern, replacement);
    console.log("PATCHED:", pattern.toString());
  }
}

fs.writeFileSync(file, s, "utf8");
