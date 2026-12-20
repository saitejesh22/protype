const fs = require("fs");

const file = "src/components/LiveAudioPanel.tsx";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

fs.copyFileSync(file, file + ".backup-before-language");

function replaceOnce(pattern, replacement, label) {
  const before = s;
  s = s.replace(pattern, replacement);
  if (s === before) {
    console.log("Not matched (skipped): " + label);
  } else {
    console.log("Updated: " + label);
  }
}

// Add language context import.
replaceOnce(
  /import React, \{ useEffect, useRef, useState \} from "react";/,
  'import React, { useEffect, useRef, useState } from "react";\nimport { useLanguage } from "../utils/LanguageContext";',
  "language import"
);

// Add translations inside the component.
replaceOnce(
  /(\}\) => \{\s*)const canvasRef/,
  `$1const { language } = useLanguage();

  const translations = {
    en: {
      title: "Live Radio Audio Monitor",
      dispatching: "DISPATCHING...",
      subtitle: "Continuous Verbatim Audio + Speech Capture • Auto-ready for next call immediately after each transmission",
      input: "Input:",
      noise: "Noise Floor:",
      vad: "VAD Trigger:",
      warning: "Browser Speech Recognition API is unavailable here. Use Chrome/Edge for live microphone transcription, or enter calls manually below.",
      voice: "VOICE DETECTED • CAPTURING CALL",
      active: "AUDIO STREAM ACTIVE • READY FOR CALL",
      standby: "MICROPHONE STANDBY",
      stream: "LIVE TRANSCRIPTION STREAM",
      dispatch: "Dispatch Now",
      speechLanguage: "Speech recognition language",
      listening: "Listening continuously... Speak into your mic. Call auto-logs after brief silence or 'Over'/'Out', and stays ready for the next call.",
      start: "Click 'Start Listening' above to begin continuous hands-free voice call detection.",
      lastCall: "Last logged call:",
      callsign: "Callsign (OP-007)",
      transcript: "Enter radio transcript in English, Telugu or Hindi",
      send: "Send",
      radioCaller: "Radio caller callsign",
      manualTranscript: "Manual radio transcript"
    },
    te: {
      title: "లైవ్ రేడియో ఆడియో మానిటర్",
      dispatching: "పంపిస్తోంది...",
      subtitle: "నిరంతర ఆడియో మరియు వాయిస్ క్యాప్చర్ • ప్రతి ప్రసారం తర్వాత తదుపరి కాల్‌కు సిద్ధంగా ఉంటుంది",
      input: "ఇన్‌పుట్:",
      noise: "నాయిస్ స్థాయి:",
      vad: "వాయిస్ గుర్తింపు స్థాయి:",
      warning: "బ్రౌజర్ స్పీచ్ రికగ్నిషన్ అందుబాటులో లేదు. లైవ్ వాయిస్ ట్రాన్స్‌క్రిప్షన్ కోసం Chrome లేదా Edge ఉపయోగించండి, లేదా క్రింద మాన్యువల్‌గా నమోదు చేయండి.",
      voice: "వాయిస్ గుర్తించబడింది • కాల్ రికార్డ్ అవుతోంది",
      active: "ఆడియో స్ట్రీమ్ యాక్టివ్ • కాల్ కోసం సిద్ధంగా ఉంది",
      standby: "మైక్రోఫోన్ సిద్ధంగా ఉంది",
      stream: "లైవ్ ట్రాన్స్‌క్రిప్షన్",
      dispatch: "ఇప్పుడే పంపండి",
      speechLanguage: "స్పీచ్ గుర్తింపు భాష",
      listening: "నిరంతరం వింటోంది... మైక్‌లో మాట్లాడండి. కొద్దిసేపు నిశ్శబ్దం లేదా Over/Out తర్వాత కాల్ ఆటోమేటిక్‌గా నమోదు అవుతుంది.",
      start: "వాయిస్ గుర్తింపును ప్రారంభించడానికి పైన Start Listening క్లిక్ చేయండి.",
      lastCall: "చివరిగా నమోదు చేసిన కాల్:",
      callsign: "కాల్‌సైన్ (OP-007)",
      transcript: "ఇంగ్లీష్, తెలుగు లేదా హిందీలో రేడియో సందేశాన్ని నమోదు చేయండి",
      send: "పంపండి",
      radioCaller: "రేడియో కాలర్ కాల్‌సైన్",
      manualTranscript: "మాన్యువల్ రేడియో సందేశం"
    },
    hi: {
      title: "लाइव रेडियो ऑडियो मॉनिटर",
      dispatching: "भेजा जा रहा है...",
      subtitle: "निरंतर ऑडियो और वॉइस कैप्चर • हर प्रसारण के बाद अगली कॉल के लिए तैयार",
      input: "इनपुट:",
      noise: "नॉइज़ स्तर:",
      vad: "वॉइस पहचान स्तर:",
      warning: "ब्राउज़र स्पीच रिकग्निशन उपलब्ध नहीं है। लाइव वॉइस ट्रांसक्रिप्शन के लिए Chrome या Edge उपयोग करें, या नीचे मैन्युअल रूप से दर्ज करें।",
      voice: "आवाज़ मिली • कॉल रिकॉर्ड हो रही है",
      active: "ऑडियो स्ट्रीम सक्रिय • कॉल के लिए तैयार",
      standby: "माइक्रोफ़ोन तैयार है",
      stream: "लाइव ट्रांसक्रिप्शन स्ट्रीम",
      dispatch: "अभी भेजें",
      speechLanguage: "स्पीच पहचान भाषा",
      listening: "लगातार सुन रहा है... माइक्रोफ़ोन में बोलें। थोड़ी देर की चुप्पी या Over/Out के बाद कॉल अपने आप दर्ज होगी।",
      start: "वॉइस पहचान शुरू करने के लिए ऊपर Start Listening पर क्लिक करें।",
      lastCall: "आखिरी दर्ज कॉल:",
      callsign: "कॉलसाइन (OP-007)",
      transcript: "अंग्रेज़ी, तेलुगु या हिंदी में रेडियो संदेश दर्ज करें",
      send: "भेजें",
      radioCaller: "रेडियो कॉलर कॉलसाइन",
      manualTranscript: "मैन्युअल रेडियो संदेश"
    }
  };

  const t = translations[language];

  const canvasRef`,
  "translation dictionary"
);

// Header and audio meters.
replaceOnce(/<span>Live Radio Audio Monitor<\/span>/, "<span>{t.title}</span>", "panel title");
replaceOnce(/DISPATCHING\.\.\./, "{t.dispatching}", "dispatching label");
replaceOnce(
  /Continuous Verbatim Audio \+ Speech Capture[\s\S]*?for next call immediately after each transmission/,
  "{t.subtitle}",
  "subtitle"
);
replaceOnce(/<span className="text-slate-400">Input: <\/span>/, '<span className="text-slate-400">{t.input} </span>', "input meter");
replaceOnce(/<span className="text-slate-400">Noise Floor: <\/span>/, '<span className="text-slate-400">{t.noise} </span>', "noise meter");
replaceOnce(/<span className="text-slate-400">VAD Trigger: <\/span>/, '<span className="text-slate-400">{t.vad} </span>', "VAD meter");

// Browser warning.
replaceOnce(
  /Browser Speech Recognition API is unavailable here\.\s*Use Chrome\/Edge for live microphone transcription,\s*or enter calls manually below\./,
  "{t.warning}",
  "browser warning"
);

// Live audio status.
replaceOnce(/"VOICE DETECTED â€¢ CAPTURING CALL"/, "t.voice", "voice detected status");
replaceOnce(/"AUDIO STREAM ACTIVE â€¢ READY FOR CALL"/, "t.active", "audio active status");
replaceOnce(/"MICROPHONE STANDBY"/, "t.standby", "microphone standby");

// Transcription area.
replaceOnce(/<span>LIVE TRANSCRIPTION STREAM<\/span>/, "<span>{t.stream}</span>", "transcription heading");
replaceOnce(/>Dispatch Now<\/button>/, ">{t.dispatch}</button>", "dispatch button");
replaceOnce(/Speech recognition language/, "{t.speechLanguage}", "speech language label");
replaceOnce(/aria-label="Speech Recognition Language"/, "aria-label={t.speechLanguage}", "speech language accessibility label");

// Empty transcript messages.
replaceOnce(
  /"Listening continuously\.\.\. Speak into your mic\. Call auto-logs after brief silence or 'Over'\/'Out', and stays ready for the next call\."/,
  "t.listening",
  "listening message"
);
replaceOnce(
  /"Click 'Start Listening' above to begin continuous hands-free voice call detection\."/,
  "t.start",
  "start listening message"
);
replaceOnce(/Last logged call:/, "{t.lastCall}", "last call label");

// Manual form.
replaceOnce(/placeholder="Callsign \(OP-007\)"/, "placeholder={t.callsign}", "callsign placeholder");
replaceOnce(/aria-label="Radio caller callsign"/, "aria-label={t.radioCaller}", "callsign accessibility label");
replaceOnce(
  /placeholder="Enter radio transcript in English, Telugu or Hindi"/,
  "placeholder={t.transcript}",
  "transcript placeholder"
);
replaceOnce(/aria-label="Manual radio transcript"/, "aria-label={t.manualTranscript}", "transcript accessibility label");
replaceOnce(/<span>Send<\/span>/, "<span>{t.send}</span>", "send button");

// Clean language option labels; keep language codes and recognition logic unchanged.
s = s.replace(
  /label: "Telugu \(India\)[^"]*"/,
  'label: "Telugu (India)"'
);
s = s.replace(
  /label: "Hindi \(India\)[^"]*"/,
  'label: "Hindi (India)"'
);

fs.writeFileSync(file, s, "utf8");
console.log("\nPatch completed. Backup saved as " + file + ".backup-before-language");
