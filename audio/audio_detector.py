"""
Continuous Live Audio & Voice Activity Detector (VAD) for RADAR-AI.
Monitors Baofeng radio / sound card input, computes noise floor, and segments transmissions.
"""

import time
import numpy as np
from typing import Optional, Callable, Dict, Any

class AudioDetector:
    def __init__(
        self,
        sample_rate: int = 16000,
        chunk_size: int = 1024,
        silence_duration_sec: float = 1.2,
        min_speech_duration_sec: float = 0.6,
        max_segment_duration_sec: float = 30.0
    ):
        self.sample_rate = sample_rate
        self.chunk_size = chunk_size
        self.silence_duration_sec = silence_duration_sec
        self.min_speech_duration_sec = min_speech_duration_sec
        self.max_segment_duration_sec = max_segment_duration_sec
        
        # Adaptive thresholds
        self.noise_floor_db = -54.0
        self.speech_threshold_db = -38.0
        self.is_calibrating = False
        self.is_listening = False
        
        # State tracking
        self.in_transmission = False
        self.transmission_buffer = []
        self.last_speech_time = 0.0
        self.transmission_start_time = 0.0

    def calibrate_noise_floor(self, calibration_chunks: list) -> float:
        """Calculates ambient noise floor and sets adaptive trigger threshold."""
        if not calibration_chunks:
            return self.noise_floor_db
            
        energies = []
        for chunk in calibration_chunks:
            rms = np.sqrt(np.mean(np.square(chunk)))
            db = 20 * np.log10(max(rms, 1e-6))
            energies.append(db)
            
        self.noise_floor_db = float(np.median(energies))
        # Set speech trigger threshold 14 dB above background noise floor
        self.speech_threshold_db = max(-45.0, self.noise_floor_db + 14.0)
        return self.noise_floor_db

    def process_chunk(self, chunk: np.ndarray, on_transmission_ready: Optional[Callable] = None) -> Dict[str, Any]:
        """
        Processes real-time audio chunk, tracking energy, speech duration, and silence tail.
        """
        now = time.time()
        rms = np.sqrt(np.mean(np.square(chunk)))
        current_db = float(20 * np.log10(max(rms, 1e-6)))
        is_speech = current_db > self.speech_threshold_db

        event = None
        
        if is_speech:
            if not self.in_transmission:
                self.in_transmission = True
                self.transmission_start_time = now
                self.transmission_buffer = [chunk]
                event = "TRANSMISSION_START"
            else:
                self.transmission_buffer.append(chunk)
            self.last_speech_time = now
        else:
            if self.in_transmission:
                self.transmission_buffer.append(chunk)
                # Check for silence timeout or max segment reached
                silence_elapsed = now - self.last_speech_time
                segment_elapsed = now - self.transmission_start_time
                
                if silence_elapsed >= self.silence_duration_sec or segment_elapsed >= self.max_segment_duration_sec:
                    # Finalize transmission segment
                    total_duration = segment_elapsed
                    if total_duration >= self.min_speech_duration_sec:
                        complete_audio = np.concatenate(self.transmission_buffer)
                        event = "TRANSMISSION_COMPLETE"
                        if on_transmission_ready:
                            on_transmission_ready(complete_audio, total_duration)
                    else:
                        event = "TRANSMISSION_DISCARDED_NOISE"
                    
                    self.in_transmission = False
                    self.transmission_buffer = []

        return {
            "current_db": round(current_db, 1),
            "noise_floor_db": round(self.noise_floor_db, 1),
            "threshold_db": round(self.speech_threshold_db, 1),
            "is_speech": is_speech,
            "in_transmission": self.in_transmission,
            "event": event
        }
