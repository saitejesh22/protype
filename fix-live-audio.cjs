const fs = require("fs");
const file = "src/components/LiveAudioPanel.tsx";
let s = fs.readFileSync(file, "utf8");

const fixes = [
  ['dispatching: "{t.dispatching}"', 'dispatching: "DISPATCHING..."'],
  ['subtitle: "{t.subtitle}"', 'subtitle: "Continuous Verbatim Audio + Speech Capture - Auto-ready for next call immediately after each transmission"'],
  ['warning: "{t.warning}"', 'warning: "Browser Speech Recognition API is unavailable here. Use Chrome/Edge for live microphone transcription, or enter calls manually below."'],
  ['standby: t.standby', 'standby: "MICROPHONE STANDBY"'],
  ['listening: t.listening', 'listening: "Listening continuously... Speak into your mic. Call auto-logs after brief silence or Over/Out."'],
  ['start: t.start', 'start: "Click Start Listening above to begin continuous hands-free voice call detection."'],
  ['speechLanguage: "{t.speechLanguage}"', 'speechLanguage: "Speech recognition language"'],
  ['lastCall: "{t.lastCall}"', 'lastCall: "Last logged call:"']
];

for (const [oldText, newText] of fixes) {
  if (!s.includes(oldText)) {
    console.log("Not found: " + oldText);
  } else {
    s = s.replace(oldText, newText);
    console.log("Fixed: " + oldText);
  }
}

fs.writeFileSync(file, s, "utf8");
