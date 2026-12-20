/**
 * Web Audio API + Continuous SpeechRecognition + 16kHz WAV Capture Engine for RADAR-AI.
 * Captures live microphone/radio audio with a 1.2s pre-roll ring buffer so no opening words
 * are clipped, runs uninterrupted multi-call speech transcription, and packages exact WAV
 * audio per transmission for high-accuracy server-side Gemini transcription.
 */

import {
  normalizeRadioTranscript,
  selectBestSpeechAlternative
} from "../utils/transcriptNormalizer";

export interface AudioPayload {
  audioBase64: string;
  audioMimeType: string;
}

export interface AudioMetrics {
  currentDb: number;
  noiseFloorDb: number;
  thresholdDb: number;
  isSpeech: boolean;
  inTransmission: boolean;
  state: "IDLE" | "CALIBRATING" | "LISTENING" | "TRANSMITTING";
  durationSeconds: number;
  lastTranscript?: string;
  lastCompletedTranscript?: string;
  speechSupported: boolean;
  errorMessage?: string | null;
}

const TARGET_SAMPLE_RATE = 16000;
const PRE_ROLL_SECONDS = 1.2;
const MAX_TRANSMISSION_SAMPLES = TARGET_SAMPLE_RATE * 32; // Cap at 32s

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    return new Float32Array(input);
  }
  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : input[Math.min(start, input.length - 1)] || 0;
  }
  return result;
}

function encodeWavBase64(chunks: Float32Array[], sampleRate = TARGET_SAMPLE_RATE): string {
  let totalSamples = 0;
  for (const c of chunks) totalSamples += c.length;
  if (totalSamples < sampleRate * 0.25) return "";

  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, totalSamples * 2, true);

  let offset = 44;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i++) {
      const s = Math.max(-1, Math.min(1, chunk[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const sliceSize = 0x8000;
  for (let i = 0; i < bytes.length; i += sliceSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + sliceSize));
  }
  return btoa(binary);
}

export class LiveRadioAudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private muteGainNode: GainNode | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private animFrameId: number | null = null;
  private watchdogTimer: ReturnType<typeof setInterval> | null = null;
  private signOffTimer: ReturnType<typeof setTimeout> | null = null;

  // VAD parameters
  private noiseFloorDb = -55.0;
  private thresholdDb = -42.0;
  private isListening = false;
  private inTransmission = false;
  private transmissionStartTime = 0;
  private lastSpeechTime = 0;
  private state: AudioMetrics["state"] = "IDLE";
  private currentDb = -70.0;
  private lastMetricsEmitTime = 0;

  // 16kHz PCM Pre-Roll + Active Call Audio Buffers
  private preRollChunks: Float32Array[] = [];
  private preRollSamples = 0;
  private activeAudioChunks: Float32Array[] = [];
  private activeAudioSamples = 0;

  // Speech Recognition state
  private recognition: any = null;
  private recognitionActive = false;
  private recognitionStarting = false;
  private recognitionLang = "en-IN";
  private speechSupported = false;
  private errorMessage: string | null = null;

  // Zero-loss multi-call transcript buffers
  private sessionResultOffset = 0;
  private consumedPrefixAtSlot: Record<number, string> = {};
  private committedChunks: string[] = [];
  private currentSessionText = "";
  private lastTranscriptSnapshot = "";
  private lastCompletedTranscript = "";
  private latestResultsList: any = null;

  private onTransmissionCompleteCallback:
    | ((transcript: string, metrics: AudioMetrics, audioPayload?: AudioPayload) => void)
    | null = null;
  private onMetricsUpdateCallback: ((metrics: AudioMetrics) => void) | null = null;

  constructor() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    this.speechSupported = Boolean(SpeechRecognition);
  }

  setLanguage(lang: string) {
    this.recognitionLang = lang;
    if (this.isListening && this.recognition) {
      if (this.getLiveTranscript().trim().length >= 2) {
        this.finalizeCurrentTransmission();
      }
      this.recognition.lang = lang;
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
    }
  }

  getLanguage(): string {
    return this.recognitionLang;
  }

  private beginTransmissionCapture(now = Date.now()) {
    if (this.inTransmission) return;
    this.inTransmission = true;
    this.state = "TRANSMITTING";
    this.transmissionStartTime = now;
    this.lastSpeechTime = now;
    // Copy pre-roll buffer into active call buffer so first syllable is never clipped
    this.activeAudioChunks = [...this.preRollChunks];
    this.activeAudioSamples = this.preRollSamples;
    this.preRollChunks = [];
    this.preRollSamples = 0;
  }

  private createRecognitionInstance() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.speechSupported = false;
      return null;
    }

    this.speechSupported = true;
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.lang = this.recognitionLang;

    rec.onstart = () => {
      this.recognitionStarting = false;
      this.recognitionActive = true;
      this.errorMessage = null;
      this.sessionResultOffset = 0;
      this.consumedPrefixAtSlot = {};
      this.latestResultsList = null;
      this.emitMetrics(true);
    };

    rec.onspeechstart = () => {
      if (!this.isListening) return;
      const now = Date.now();
      this.beginTransmissionCapture(now);
      this.lastSpeechTime = now;
      this.emitMetrics(true);
    };

    rec.onresult = (event: any) => {
      if (!this.isListening) return;

      this.latestResultsList = event.results;
      const built = this.extractSessionTranscript(event.results);
      this.currentSessionText = built;

      const combined = this.getLiveTranscript();
      if (combined && combined !== this.lastTranscriptSnapshot) {
        this.lastTranscriptSnapshot = combined;
        const now = Date.now();
        this.beginTransmissionCapture(now);
        this.lastSpeechTime = now;
        this.emitMetrics(true);

        if (this.signOffTimer) {
          clearTimeout(this.signOffTimer);
          this.signOffTimer = null;
        }

        // Wait for trailing audio and final speech-recognition results.
        const hasRadioEnd = /\b(?:over\s+and\s+out|over|out|roger\s+that|roger|copy\s+that|stand\s+by)\s*[.!?]*$/i.test(
          combined
        );

        if (hasRadioEnd && combined.length >= 4) {
          this.signOffTimer = setTimeout(() => {
            this.signOffTimer = null;

            const latestTranscript = this.getLiveTranscript().trim();
            const stillHasRadioEnd =
              /\b(?:over\s+and\s+out|over|out|roger\s+that|roger|copy\s+that|stand\s+by)\s*[.!?]*$/i.test(
                latestTranscript
              );

            if (
              this.isListening &&
              latestTranscript.length >= 4 &&
              stillHasRadioEnd
            ) {
              this.finalizeCurrentTransmission();
            }
          }, 1500);
        }
      }
    };

    rec.onerror = (event: any) => {
      const err = event?.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        this.errorMessage = "Microphone / speech permission denied. Please allow mic access.";
        this.emitMetrics(true);
      } else if (err === "audio-capture") {
        this.errorMessage = "No microphone audio captured. Check your input device.";
        this.emitMetrics(true);
      } else if (err === "network") {
        this.errorMessage = "Speech recognition network interruption — using direct audio capture.";
        this.emitMetrics(true);
      }
    };

    rec.onend = () => {
      this.recognitionActive = false;
      this.recognitionStarting = false;

      if (!this.isListening) return;

      if (this.currentSessionText.trim()) {
        this.committedChunks.push(this.currentSessionText.trim());
        this.currentSessionText = "";
      }

      this.sessionResultOffset = 0;
      this.consumedPrefixAtSlot = {};
      this.latestResultsList = null;

      // Allow the browser to release the previous session.
      setTimeout(() => {
        if (
          this.isListening &&
          !this.recognitionActive &&
          !this.recognitionStarting
        ) {
          this.startRecognitionSafe();
        }
      }, 300);
    };

    return rec;
  }

  private stripConsumedPrefix(text: string, consumed: string): string {
    if (!consumed) return text;
    if (text.toLowerCase().startsWith(consumed.toLowerCase())) {
      return text.slice(consumed.length).replace(/^[\s.,!?;:-]+/, "");
    }

    const normalizeWords = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

    const consumedWords = normalizeWords(consumed);
    if (consumedWords.length === 0) return text;

    const tokenMatches = Array.from(text.matchAll(/[a-zA-Z0-9]+/g));
    if (tokenMatches.length < consumedWords.length) return text;

    let matchingPrefixCount = 0;
    for (let j = 0; j < consumedWords.length; j++) {
      if (tokenMatches[j][0].toLowerCase() === consumedWords[j]) {
        matchingPrefixCount++;
      } else {
        break;
      }
    }

    // Cut either full match OR >= 70% leading prefix overlap if Chrome tweaked 1 trailing word
    if (matchingPrefixCount === consumedWords.length || (consumedWords.length >= 3 && matchingPrefixCount >= consumedWords.length - 1)) {
      const cutTokenCount = matchingPrefixCount === consumedWords.length ? consumedWords.length : Math.min(tokenMatches.length, consumedWords.length);
      const lastConsumedMatch = tokenMatches[cutTokenCount - 1];
      const cutIndex = (lastConsumedMatch.index ?? 0) + lastConsumedMatch[0].length;
      return text.slice(cutIndex).replace(/^[\s.,!?;:-]+/, "");
    }

    return text;
  }

  private extractSessionTranscript(results: any): string {
    if (!results) return "";
    const segments: string[] = [];

    for (let i = this.sessionResultOffset; i < results.length; i++) {
      const result = results[i];
      if (!result || !result[0]) continue;

      let text = selectBestSpeechAlternative(result);
      const consumed = this.consumedPrefixAtSlot[i];

      if (consumed) {
        text = this.stripConsumedPrefix(text, consumed);
      }

      if (text.trim()) {
        segments.push(text.trim());
      }

      if (result.isFinal && i === this.sessionResultOffset && !text.trim()) {
        delete this.consumedPrefixAtSlot[i];
        this.sessionResultOffset = i + 1;
      }
    }

    return segments.join(" ").replace(/\s+/g, " ").trim();
  }

  private getLiveTranscript(): string {
    const all = [...this.committedChunks];
    if (this.currentSessionText.trim()) {
      all.push(this.currentSessionText.trim());
    }
    const joined = all.join(" ").replace(/\s+/g, " ").trim();
    return normalizeRadioTranscript(joined);
  }

  private startRecognitionSafe() {
    if (
      !this.isListening ||
      this.recognitionActive ||
      this.recognitionStarting ||
      !this.speechSupported
    ) {
      return;
    }

    try {
      if (!this.recognition) {
        this.recognition = this.createRecognitionInstance();
      }

      if (!this.recognition) return;

      const currentRecognition = this.recognition;

      currentRecognition.lang = this.recognitionLang;
      this.recognitionStarting = true;
      currentRecognition.start();

      // Recover if the browser never sends an onstart event.
      setTimeout(() => {
        if (
          this.isListening &&
          this.recognition === currentRecognition &&
          this.recognitionStarting
        ) {
          this.recognitionStarting = false;

          try {
            currentRecognition.stop();
          } catch {
            // Browser may already have stopped the session.
          }
        }
      }, 5000);

    } catch (error) {
      this.recognitionStarting = false;
      this.recognitionActive = false;

      // Discard the failed instance and create a fresh one.
      this.recognition = null;

      setTimeout(() => {
        if (this.isListening && !this.recognitionActive) {
          this.startRecognitionSafe();
        }
      }, 500);
    }
  }

  async startListening(deviceId?: string): Promise<boolean> {
    try {
      if (this.isListening) {
        this.stopListening();
      }

      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }

      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      };

      this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.5;
      this.sourceNode.connect(this.analyser);

      // Continuous 16kHz PCM recorder via ScriptProcessor + muted GainNode
      const sampleRate = this.audioContext.sampleRate;
      const maxPreRollSamples = Math.round(TARGET_SAMPLE_RATE * PRE_ROLL_SECONDS);
      this.preRollChunks = [];
      this.preRollSamples = 0;
      this.activeAudioChunks = [];
      this.activeAudioSamples = 0;

      this.processorNode = this.audioContext.createScriptProcessor(2048, 1, 1);
      this.muteGainNode = this.audioContext.createGain();
      this.muteGainNode.gain.value = 0;

      this.processorNode.onaudioprocess = (ev) => {
        if (!this.isListening) return;
        const input = ev.inputBuffer.getChannelData(0);
        const downsampled = downsampleTo16k(input, sampleRate);

        if (this.inTransmission) {
          if (this.activeAudioSamples < MAX_TRANSMISSION_SAMPLES) {
            this.activeAudioChunks.push(downsampled);
            this.activeAudioSamples += downsampled.length;
          }
        } else {
          this.preRollChunks.push(downsampled);
          this.preRollSamples += downsampled.length;
          while (this.preRollSamples > maxPreRollSamples && this.preRollChunks.length > 1) {
            const removed = this.preRollChunks.shift()!;
            this.preRollSamples -= removed.length;
          }
        }
      };

      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.muteGainNode);
      this.muteGainNode.connect(this.audioContext.destination);

      this.isListening = true;
      this.inTransmission = false;
      this.state = "CALIBRATING";
      this.errorMessage = null;
      this.committedChunks = [];
      this.currentSessionText = "";
      this.lastTranscriptSnapshot = "";
      this.sessionResultOffset = 0;
      this.consumedPrefixAtSlot = {};
      this.latestResultsList = null;

      this.recognition = this.createRecognitionInstance();
      this.startRecognitionSafe();

      if (this.watchdogTimer) clearInterval(this.watchdogTimer);
      this.watchdogTimer = setInterval(() => {
        if (
          this.isListening &&
          this.speechSupported &&
          !this.recognitionActive &&
          !this.recognitionStarting
        ) {
          this.startRecognitionSafe();
        }
      }, 1500);

      setTimeout(() => {
        if (this.isListening && this.state === "CALIBRATING") {
          this.state = this.inTransmission ? "TRANSMITTING" : "LISTENING";
          this.thresholdDb = Math.max(-48.0, Math.min(-28.0, this.noiseFloorDb + 9.0));
          this.emitMetrics(true);
        }
      }, 800);

      this.emitMetrics(true);
      this.startLoop();
      return true;
    } catch (err: any) {
      console.error("Failed to access audio device:", err);
      this.errorMessage = err?.message || "Failed to access microphone.";
      this.state = "IDLE";
      this.isListening = false;
      this.emitMetrics(true);
      return false;
    }
  }

  stopListening() {
    if (this.isListening && (this.getLiveTranscript().trim().length >= 2 || this.activeAudioSamples >= TARGET_SAMPLE_RATE * 0.5)) {
      this.finalizeCurrentTransmission();
    }

    this.isListening = false;
    this.inTransmission = false;
    this.state = "IDLE";

    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.signOffTimer) {
      clearTimeout(this.signOffTimer);
      this.signOffTimer = null;
    }
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
      this.recognitionActive = false;
      this.recognitionStarting = false;
    }
    if (this.processorNode) {
      try {
        this.processorNode.disconnect();
      } catch {
        // ignore
      }
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }
    if (this.muteGainNode) {
      try {
        this.muteGainNode.disconnect();
      } catch {
        // ignore
      }
      this.muteGainNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch {
        // ignore
      }
      this.audioContext = null;
    }

    this.analyser = null;
    this.sourceNode = null;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.activeAudioChunks = [];
    this.activeAudioSamples = 0;
    this.committedChunks = [];
    this.currentSessionText = "";
    this.lastTranscriptSnapshot = "";
    this.emitMetrics(true);
  }

  /**
   * Finalizes the active voice call, packages both the live speech transcript AND
   * exact 16kHz WAV audio clip for verbatim server transcription, and immediately readies for the next call.
   */
  finalizeCurrentTransmission() {
    if (this.signOffTimer) {
      clearTimeout(this.signOffTimer);
      this.signOffTimer = null;
    }

    const finalTranscript = this.getLiveTranscript().trim();
    const audioChunksCopy = this.activeAudioChunks;
    const recordedSamples = this.activeAudioSamples;

    // Immediately reset audio capture buffers so next call begins cleanly
    this.activeAudioChunks = [];
    this.activeAudioSamples = 0;

    // Encode WAV base64 if at least 0.35s of audio was captured
    let audioPayload: AudioPayload | undefined;
    if (recordedSamples >= TARGET_SAMPLE_RATE * 0.35) {
      const wavBase64 = encodeWavBase64(audioChunksCopy, TARGET_SAMPLE_RATE);
      if (wavBase64) {
        audioPayload = { audioBase64: wavBase64, audioMimeType: "audio/wav" };
      }
    }

    if (this.latestResultsList) {
      for (let i = this.sessionResultOffset; i < this.latestResultsList.length; i++) {
        const res = this.latestResultsList[i];
        if (!res) continue;
        if (res.isFinal) {
          delete this.consumedPrefixAtSlot[i];
          this.sessionResultOffset = i + 1;
        } else {
          const chosen = selectBestSpeechAlternative(res);
          if (chosen) {
            this.consumedPrefixAtSlot[i] = chosen;
          }
        }
      }
    }

    this.committedChunks = [];
    this.currentSessionText = "";
    this.lastTranscriptSnapshot = "";
    this.inTransmission = false;
    this.state = this.isListening ? "LISTENING" : "IDLE";

    // Dispatch if we got speech text OR substantial voice audio (>= 0.65s) even if browser STT lagged
    const hasUsableAudio = Boolean(audioPayload && recordedSamples >= TARGET_SAMPLE_RATE * 0.65);
    if (finalTranscript.length >= 2 || hasUsableAudio) {
      const dispatchText = finalTranscript.length >= 2 ? finalTranscript : "[Transcribing radio audio...]";
      this.lastCompletedTranscript = dispatchText;
      const metricsSnapshot = this.getMetrics(dispatchText);
      this.emitMetrics(true);

      if (this.onTransmissionCompleteCallback) {
        this.onTransmissionCompleteCallback(dispatchText, metricsSnapshot, audioPayload);
      }
    } else {
      this.emitMetrics(true);
    }
  }

  private startLoop() {
    if (!this.analyser) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    const update = () => {
      if (!this.isListening || !this.analyser) return;

      this.analyser.getByteTimeDomainData(dataArray);

      let sumSquares = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      const db = 20 * Math.log10(Math.max(rms, 1e-5));
      this.currentDb = db;

      const now = Date.now();

      if (this.state === "CALIBRATING" || (!this.inTransmission && db < this.noiseFloorDb + 5)) {
        this.noiseFloorDb = this.noiseFloorDb * 0.94 + db * 0.06;
        this.thresholdDb = Math.max(-48.0, Math.min(-28.0, this.noiseFloorDb + 9.0));
      }

      const isSpeech = db > this.thresholdDb;
      const liveText = this.getLiveTranscript();

      if (isSpeech) {
        if (!this.inTransmission) {
          this.beginTransmissionCapture(now);
        }
        this.lastSpeechTime = now;
      } else if (this.inTransmission) {
        const silenceDuration = (now - this.lastSpeechTime) / 1000;
        const totalDuration = (now - this.transmissionStartTime) / 1000;

        // Instant finalize on radio sign-off ("over"/"out"), or 1.8s natural silence so mid-sentence pauses aren't cut off
        const hasSignOff = /\b(?:over\s+and\s+out|over|out|roger\s+that|roger|copy\s+that|stand\s+by)\s*[.!?]*$/i.test(liveText);
        const silenceTimeout = hasSignOff ? 1.5 : 1.8;

        if (silenceDuration >= silenceTimeout || totalDuration >= 30.0) {
          this.finalizeCurrentTransmission();
        }
      }

      this.emitMetrics(false);
      this.animFrameId = requestAnimationFrame(update);
    };

    update();
  }

  private emitMetrics(force: boolean) {
    if (!this.onMetricsUpdateCallback) return;
    const now = Date.now();
    if (!force && now - this.lastMetricsEmitTime < 90) {
      return;
    }
    this.lastMetricsEmitTime = now;
    this.onMetricsUpdateCallback(this.getMetrics());
  }

  getMetrics(transcriptOverride?: string): AudioMetrics {
    const duration = this.inTransmission ? (Date.now() - this.transmissionStartTime) / 1000 : 0;
    return {
      currentDb: Math.round(this.currentDb),
      noiseFloorDb: Math.round(this.noiseFloorDb),
      thresholdDb: Math.round(this.thresholdDb),
      isSpeech: this.currentDb > this.thresholdDb,
      inTransmission: this.inTransmission,
      state: this.state,
      durationSeconds: parseFloat(duration.toFixed(1)),
      lastTranscript: transcriptOverride ?? this.getLiveTranscript(),
      lastCompletedTranscript: this.lastCompletedTranscript,
      speechSupported: this.speechSupported,
      errorMessage: this.errorMessage
    };
  }

  getWaveformData(): Uint8Array | null {
    if (!this.analyser) return null;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    return data;
  }

  getFrequencyData(): Uint8Array | null {
    if (!this.analyser) return null;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  onTransmissionComplete(
    cb: (transcript: string, metrics: AudioMetrics, audioPayload?: AudioPayload) => void
  ) {
    this.onTransmissionCompleteCallback = cb;
  }

  onMetricsUpdate(cb: (metrics: AudioMetrics) => void) {
    this.onMetricsUpdateCallback = cb;
  }

  updateLastCompletedTranscript(text: string) {
    this.lastCompletedTranscript = text;
    this.emitMetrics(true);
  }
}
