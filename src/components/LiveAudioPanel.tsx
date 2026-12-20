
import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../utils/LanguageContext";
import {
  Radio,
  Send,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Globe
} from "lucide-react";
import { AudioMetrics, LiveRadioAudioEngine } from "../services/audioDetector";

interface LiveAudioPanelProps {
  audioEngine: LiveRadioAudioEngine | null;
  audioMetrics: AudioMetrics | null;
  isListening: boolean;
  onSendManualTranscript: (text: string, source: string) => void;
  isAnalyzing: boolean;
}

const SPEECH_LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "te-IN", label: "Telugu (India)" },
  { code: "hi-IN", label: "Hindi (India)" },
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" }
];

export const LiveAudioPanel: React.FC<LiveAudioPanelProps> = ({
  audioEngine,
  audioMetrics,
  isListening,
  onSendManualTranscript,
  isAnalyzing
}) => {
  const { language } = useLanguage();

  const translations = {
    en: {
      title: "Live Radio Audio Monitor",
      dispatching: "{t.dispatching}",
      subtitle: "Continuous Verbatim Audio + Speech Capture - Auto-ready for next call immediately after each transmission",
      input: "Input:",
      noise: "Noise Floor:",
      vad: "VAD Trigger:",
      warning: "Browser Speech Recognition API is unavailable here. Use Chrome/Edge for live microphone transcription, or enter calls manually below.",
      voice: "VOICE DETECTED • CAPTURING CALL",
      active: "AUDIO STREAM ACTIVE • READY FOR CALL",
      standby: "MICROPHONE STANDBY",
      stream: "LIVE TRANSCRIPTION STREAM",
      dispatch: "{t.dispatch}",
      speechLanguage: "Speech recognition language",
      listening: "Listening continuously... Speak into your mic. Call auto-logs after brief silence or Over/Out.",
      start: "Click Start Listening above to begin continuous hands-free voice call detection.",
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [manualText, setManualText] = useState("");
  const [manualSource, setManualSource] = useState("OP-007");
  const [selectedLang, setSelectedLang] = useState("en-IN");

  // Real-time audio waveform and spectrum visualization
  useEffect(() => {
    let animId: number;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;

      for (let x = 0; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      for (let y = 0; y < height; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (audioEngine && isListening) {
        const waveData = audioEngine.getWaveformData();
        const freqData = audioEngine.getFrequencyData();
        const metrics = audioEngine.getMetrics();

        if (freqData) {
          const barWidth = (width / freqData.length) * 2.5;
          let barX = 0;

          for (let i = 0; i < freqData.length / 2; i++) {
            const barHeight = (freqData[i] / 255) * (height * 0.7);
            const isHot = freqData[i] > 180;

            ctx.fillStyle = isHot
              ? "rgba(244, 63, 94, 0.45)"
              : "rgba(16, 185, 129, 0.25)";

            ctx.fillRect(
              barX,
              height - barHeight,
              barWidth - 1,
              barHeight
            );

            barX += barWidth;
          }
        }

        if (waveData) {
          ctx.lineWidth = 2;
          ctx.strokeStyle =
            metrics.isSpeech || metrics.inTransmission
              ? "#f43f5e"
              : "#10b981";

          ctx.beginPath();

          const sliceWidth = width / waveData.length;
          let x = 0;

          for (let i = 0; i < waveData.length; i++) {
            const v = waveData[i] / 128.0;
            const y = (v * height) / 2;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }

            x += sliceWidth;
          }

          ctx.lineTo(width, height / 2);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "12px monospace";
        ctx.textAlign = "center";

        ctx.fillText(
          "RADIO MONITOR IDLE • CLICK 'START LISTENING' FOR LIVE VOICE DETECTION",
          width / 2,
          height / 2 - 8
        );
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [audioEngine, isListening]);

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();

    if (!manualText.trim()) return;

    onSendManualTranscript(
      manualText.trim(),
      manualSource.trim() || "OP-007"
    );

    setManualText("");
  };

  const handleLanguageChange = (lang: string) => {
    setSelectedLang(lang);
    audioEngine?.setLanguage(lang);
  };

  const handleFlushNow = () => {
    audioEngine?.finalizeCurrentTransmission();
  };

  const getStatusBadgeColor = (state?: string) => {
    switch (state) {
      case "TRANSMITTING":
        return "bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse";

      case "CALIBRATING":
        return "bg-sky-500/20 text-sky-300 border-sky-500/50";

      case "LISTENING":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/50";

      default:
        return "bg-slate-800 text-slate-400 border-slate-700";
    }
  };

  const liveWords = audioMetrics?.lastTranscript?.trim() || "";
  const lastCompleted =
    audioMetrics?.lastCompletedTranscript?.trim() || "";

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-4 flex flex-col gap-4">

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">

        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Radio className="w-4 h-4" />
          </div>

          <div>
            <h2 className="text-sm font-bold font-mono text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <span>{t.title}</span>

              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono border ${getStatusBadgeColor(audioMetrics?.state)}`}
              >
                {isListening ? audioMetrics?.state || t.active : t.standby}
              </span>

              {isAnalyzing && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono border bg-amber-500/20 text-amber-300 border-amber-500/40">
                  DISPATCHING...
                </span>
              )}
            </h2>

            <p className="text-xs text-slate-400 font-mono">{t.subtitle}</p>
          </div>
        </div>

        {/* Audio Meters */}
        <div className="flex items-center gap-2.5 text-xs font-mono flex-wrap">

          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">{t.input} </span>
            <span className={audioMetrics?.isSpeech ? "text-rose-400 font-bold" : "text-slate-200"}>
              {audioMetrics?.currentDb ?? -70} dB
            </span>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">{t.noise} </span>
            <span className="text-emerald-400">
              {audioMetrics?.noiseFloorDb ?? -55} dB
            </span>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">{t.vad} </span>
            <span className="text-amber-400">
              {audioMetrics?.thresholdDb ?? -42} dB
            </span>
          </div>

        </div>
      </div>

      {/* Speech Recognition Warning */}
      {audioMetrics && !audioMetrics.speechSupported && (
        <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-700/70 text-rose-200 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />

          <span>{t.warning}</span>
        </div>
      )}

      {/* Audio Error */}
      {audioMetrics?.errorMessage && (
        <div className="px-3 py-2 rounded-lg bg-amber-950/60 border border-amber-700/70 text-amber-200 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{audioMetrics.errorMessage}</span>
        </div>
      )}

      {/* Oscilloscope and Live Transcript */}
      <div className="flex flex-col gap-3">

        {/* Oscilloscope */}
        <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-slate-950 h-32">

          <canvas
            ref={canvasRef}
            width={960}
            height={128}
            className="w-full h-full block"
          />

          <div className="absolute top-2 left-2 flex items-center gap-2 pointer-events-none">

            <span className="flex h-2 w-2 relative">
              {isListening && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}

              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isListening ? "bg-emerald-500" : "bg-slate-600"
                }`}
              />
            </span>

            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
              {isListening ? audioMetrics?.inTransmission ? t.voice : t.active : t.standby}
            </span>

          </div>

          <div className="absolute top-2 right-2 text-[10px] font-mono text-slate-500 pointer-events-none">
            BANDPASS: 300Hz - 3400Hz (RADIO VOICE)
          </div>
        </div>

        {/* Live Transcription Stream */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex flex-col gap-2">

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">

            <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.stream}</span>
            </span>

            <div className="flex items-center gap-2">

              {isListening && liveWords && (
                <button
                  type="button"
                  onClick={handleFlushNow}
                  className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                >
                  Dispatch Now
                </button>
              )}

              {/* Language Selector */}
              <div className="flex items-center gap-1.5 text-xs text-slate-300">
                <Globe className="w-4 h-4 text-slate-400" />

                <label htmlFor="speech-language" className="sr-only">{t.speechLanguage}</label>

                <select
                  id="speech-language"
                  aria-label={t.speechLanguage}
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {SPEECH_LANGUAGES.map((language) => (
                    <option key={language.code} value={language.code}>
                      {language.label}
                    </option>
                  ))}
                </select>
              </div>

            </div>
          </div>

          {/* Transcript Display */}
          <div
            className="p-3 rounded bg-slate-900/90 border border-slate-800/80 min-h-[60px] flex items-center"
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="text-sm font-mono text-slate-100 leading-relaxed">
              {liveWords ? (
                <span className="text-amber-200">
                  "{liveWords}"
                </span>
              ) : (
                <span className="text-slate-400">
                  {isListening
                    ? "Listening continuously... Speak into your mic. Call auto-logs after brief silence or 'Over'/'Out', and stays ready for the next call."
                    : "Click 'Start Listening' above to begin continuous hands-free voice call detection."}
                </span>
              )}
            </p>
          </div>

          {/* Last Completed Transmission */}
          {lastCompleted && (
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400/90 px-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" />

              <span className="truncate">
                Last logged call:
                <span className="text-slate-300">
                  " {lastCompleted} "
                </span>
              </span>
            </div>
          )}

        </div>

        {/* Manual Transmission Dispatch */}
        <form
          onSubmit={handleSubmitManual}
          className="flex flex-col sm:flex-row items-stretch gap-2 text-sm font-mono"
        >

          <input
            type="text"
            value={manualSource}
            onChange={(e) => setManualSource(e.target.value)}
            placeholder={t.callsign}
            aria-label={t.radioCaller}
            className="w-full sm:w-32 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder={t.transcript}
            aria-label={t.manualTranscript}
            className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <button
            type="submit"
            disabled={isAnalyzing || !manualText.trim()}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{t.send}</span>
          </button>

        </form>

      </div>
    </div>
  );
};
