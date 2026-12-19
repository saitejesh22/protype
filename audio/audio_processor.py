"""
Audio Processor for RADAR-AI.
Combines enhancement, filtering, normalization, and preparation for transcription.
"""

import numpy as np
from typing import Dict, Any, Tuple
from .noise_reduction import apply_bandpass_filter, normalize_audio, reduce_radio_static

class AudioProcessor:
    def __init__(self, sample_rate: int = 16000):
        self.sample_rate = sample_rate

    def enhance_transmission(self, raw_audio: np.ndarray) -> Tuple[np.ndarray, Dict[str, Any]]:
        """
        Enhances raw live radio transmission:
        1. Filters out sub-bass and high frequency radio hiss (bandpass 300-3400Hz)
        2. Applies spectral static reduction
        3. Normalizes volume
        """
        if len(raw_audio) == 0:
            return raw_audio, {"snr_db": 0.0, "duration": 0.0}

        duration = len(raw_audio) / self.sample_rate
        raw_peak = float(np.max(np.abs(raw_audio)))
        
        # 1. Bandpass filter
        filtered = apply_bandpass_filter(raw_audio, lowcut=300, highcut=3400, sample_rate=self.sample_rate)
        
        # 2. Reduce static
        denoised = reduce_radio_static(filtered)
        
        # 3. Peak normalization
        normalized = normalize_audio(denoised, target_db=-2.0)
        
        # Compute approximate SNR
        signal_pwr = np.mean(np.square(normalized))
        noise_pwr = 1e-4
        snr_db = float(10 * np.log10(max(signal_pwr / noise_pwr, 1.0)))

        metrics = {
            "duration_sec": round(duration, 2),
            "snr_db": round(snr_db, 1),
            "original_peak": round(raw_peak, 3),
            "enhanced_peak": round(float(np.max(np.abs(normalized))), 3),
            "sample_rate": self.sample_rate
        }
        
        return normalized, metrics
