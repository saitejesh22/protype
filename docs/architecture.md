# RADAR-AI Architecture Specification

## Overview
RADAR-AI is an end-to-end automated emergency intelligence platform that transforms live radio audio transmissions (from Baofeng BF-888S or sound card inputs) into structured, actionable incident command data with real-time mapping, explainable priority scoring, and WebSocket streaming.

## Automated Decision Pipeline
1. **Audio Detection**: Continuous sampling, adaptive noise floor calculation, dynamic speech threshold.
2. **Transmission End Detection**: Voice activity tracking, silence duration timeout (1.2s), and radio sign-off phrases ("OVER", "OUT", "ROGER", "COPY", "STAND BY").
3. **Audio Enhancement**: Bandpass filter (300Hz - 3400Hz), spectral static gating, peak normalization.
4. **Speech-to-Text**: Transcription with Indian English and tactical radio vocabulary recognition.
5. **Contextual AI Classifier**: Maps communication to emergency, security, and operational categories.
6. **Location Intelligence**: Global entity and landmark extractor, coordinate parser, and resolution engine.
7. **SOS / Emergency Detector**: Explicit emergency codeword detector + contextual danger recognition.
8. **Severity Engine**: Evaluates immediate risk, casualties, and environmental hazards (Low, Medium, High, Critical).
9. **Priority Scoring Engine**: Computes normalized 0-100 priority score with explainable weighted factors.
10. **Source Credibility**: Validates tactical callsigns (OP-007, PCR-12, Control) and estimates reliability.
11. **Persistence & Broadcasting**: Inserts structured incident into database and broadcasts to command dashboard via WebSocket.
