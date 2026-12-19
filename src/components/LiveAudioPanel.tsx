import React, { useEffect, useRef, useState } from "react";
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [manualText, setManualText] = useState("");
  const [manualSource, setManualSource] = useState("OP-007");
  const [selectedLang, setSelectedLang] = useState("en-IN");

  // Real-time 60fps canvas drawing of audio waveform and spectrum
  useEffect(() => {
    let animId: number;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;

      // Clear with dark tactical background
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, width, height);

      // Draw tactical frequency grid lines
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

        // 1. Draw Frequency Bars (background)
        if (freqData) {
          const barWidth = (width / freqData.length) * 2.5;
          let barX = 0;
          for (let i = 0; i < freqData.length / 2; i++) {
            const barHeight = (freqData[i] / 255) * (height * 0.7);
            const isHot = freqData[i] > 180;
            ctx.fillStyle = isHot ? "rgba(244, 63, 94, 0.45)" : "rgba(16, 185, 129, 0.25)";
            ctx.fillRect(barX, height - barHeight, barWidth - 1, barHeight);
            barX += barWidth;
          }
        }

        // 2. Draw Oscilloscope Waveform (foreground)
        if (waveData) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = metrics.isSpeech || metrics.inTransmission ? "#f43f5e" : "#10b981";
          ctx.beginPath();

          const sliceWidth = width / waveData.length;
          let x = 0;

          for (let i = 0; i < waveData.length; i++) {
            const v = waveData[i] / 128.0;
            const y = (v * height) / 2;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);

            x += sliceWidth;
          }
          ctx.lineTo(width, height / 2);
          ctx.stroke();
        }
      } else {
        // Idle heartbeat line
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("RADIO MONITOR IDLE • CLICK 'START LISTENING' FOR LIVE VOICE DETECTION", width / 2, height / 2 - 8);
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
    onSendManualTranscript(manualText.trim(), manualSource.trim() || "OP-007");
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
  const lastCompleted = audioMetrics?.lastCompletedTranscript?.trim() || "";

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
              <span>Live Radio Audio Monitor</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${getStatusBadgeColor(audioMetrics?.state)}`}>
                {isListening ? audioMetrics?.state || "LISTENING" : "STANDBY"}
              </span>
              {isAnalyzing && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono border bg-amber-500/20 text-amber-300 border-amber-500/40">
                  DISPATCHING...
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Continuous Verbatim Audio + Speech Capture • Auto-ready for next call immediately after each transmission
            </p>
          </div>
        </div>

        {/* Meters */}
        <div className="flex items-center gap-2.5 text-xs font-mono flex-wrap">
          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">Input: </span>
            <span className={audioMetrics?.isSpeech ? "text-rose-400 font-bold" : "text-slate-200"}>
              {audioMetrics?.currentDb ?? -70} dB
            </span>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">Noise Floor: </span>
            <span className="text-emerald-400">{audioMetrics?.noiseFloorDb ?? -55} dB</span>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-md">
            <span className="text-slate-400">VAD Trigger: </span>
            <span className="text-amber-400">{audioMetrics?.thresholdDb ?? -42} dB</span>
          </div>
        </div>
      </div>

      {/* Warning if SpeechRecognition is unsupported or encountered a permission/capture error */}
      {audioMetrics && !audioMetrics.speechSupported && (
        <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-700/70 text-rose-200 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Browser Speech Recognition API is unavailable here. Use Chrome/Edge for live microphone transcription, or enter calls manually below.</span>
        </div>
      )}

      {audioMetrics?.errorMessage && (
        <div className="px-3 py-2 rounded-lg bg-amber-950/60 border border-amber-700/70 text-amber-200 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{audioMetrics.errorMessage}</span>
        </div>
      )}

      {/* Oscilloscope + Live Transcript */}
      <div className="flex flex-col gap-3">
        {/* Oscilloscope Canvas */}
        <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-slate-950 h-32">
          <canvas ref={canvasRef} width={960} height={128} className="w-full h-full block" />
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
              {isListening
                ? audioMetrics?.inTransmission
                  ? "VOICE DETECTED • CAPTURING CALL"
                  : "AUDIO STREAM ACTIVE • READY FOR CALL"
                : "MICROPHONE STANDBY"}
            </span>
          </div>
          <div className="absolute top-2 right-2 text-[10px] font-mono text-slate-500 pointer-events-none">
            BANDPASS: 300Hz - 3400Hz (RADIO VOICE)
          </div>
        </div>

        {/* Live Transcript Stream Ticker */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>LIVE TRANSCRIPTION STREAM</span>
            </span>

            <div className="flex items-center gap-2">
              {isListening && liveWords && (
                <button
                  type="button"
                  onClick={handleFlushNow}
                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
                >
                  Dispatch Now
                </button>
              )}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Globe className="w-3 h-3 text-slate-400" />
                <select
                  aria-label="Speech Recognition Language"
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {SPEECH_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded bg-slate-900/90 border border-slate-800/80 min-h-[48px] flex items-center">
            <p className="text-xs font-mono text-slate-100 leading-relaxed">
              {liveWords ? (
                <span className="text-amber-200">"{liveWords}"</span>
              ) : (
                <span className="text-slate-400">
                  {isListening
                    ? "Listening continuously... Speak into your mic. Call auto-logs after brief silence or 'Over'/'Out', and stays ready for the next call."
                    : "Click 'Start Listening' above to begin continuous hands-free voice call detection."}
                </span>
              )}
            </p>
          </div>

          {lastCompleted && (
            <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400/90 px-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Last logged call: <span className="text-slate-300">"{lastCompleted}"</span>
              </span>
            </div>
          )}
        </div>

        {/* Manual Transmission Dispatch Input */}
        <form onSubmit={handleSubmitManual} className="flex items-center gap-2 text-xs font-mono">
          <input
            type="text"
            value={manualSource}
            onChange={(e) => setManualSource(e.target.value)}
            placeholder="Callsign (OP-007)"
            className="w-28 px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 font-bold"
          />
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Manual radio transcript entry (e.g. 'Control, fire reported near Eluru Main Bridge. 20 affected. Over.')"
            className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={isAnalyzing || !manualText.trim()}
            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold transition-all flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
