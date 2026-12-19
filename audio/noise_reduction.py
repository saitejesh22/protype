"""
Audio noise reduction and filtering for radio communications in RADAR-AI.
Applies bandpass filtering (300Hz-3400Hz voice band), spectral noise gating, and normalization.
"""

import numpy as np

def apply_bandpass_filter(audio: np.ndarray, lowcut: float = 300.0, highcut: float = 3400.0, sample_rate: int = 16000) -> np.ndarray:
    """Simulates analog emergency radio communication bandpass (300Hz - 3.4kHz)."""
    # Simple FFT filtering for speech bandpass
    if len(audio) == 0:
        return audio
    fft = np.fft.rfft(audio)
    freqs = np.fft.rfftfreq(len(audio), 1.0 / sample_rate)
    mask = (freqs >= lowcut) & (freqs <= highcut)
    fft_filtered = fft * mask
    return np.fft.irfft(fft_filtered, n=len(audio))

def normalize_audio(audio: np.ndarray, target_db: float = -3.0) -> np.ndarray:
    """Normalizes peak audio signal level without clipping."""
    peak = np.max(np.abs(audio))
    if peak <= 1e-6:
        return audio
    target_amplitude = 10 ** (target_db / 20.0)
    gain = target_amplitude / peak
    return np.clip(audio * gain, -1.0, 1.0)

def reduce_radio_static(audio: np.ndarray, noise_floor_rms: float = 0.01) -> np.ndarray:
    """Soft spectral gating to suppress radio hiss during inter-word pauses."""
    threshold = noise_floor_rms * 1.5
    smoothed = np.where(np.abs(audio) < threshold, audio * 0.25, audio)
    return smoothed
