# RADAR-AI Hardware & Software Setup Guide

## 1. Hardware Connection (Baofeng BF-888S)
1. Connect 3.5mm / 2.5mm K-type audio adapter cable to the Baofeng BF-888S speaker-mic port.
2. Plug the 3.5mm line-out jack into your computer's USB Sound Card Mic/Line-In port.
3. Turn on the Baofeng BF-888S and tune to Channel 1 (or designated tactical frequency).
4. Set radio volume to approximately 40-50% to prevent analog clipping.

## 2. Software Requirements
- Windows 10/11 or Linux
- Python 3.9+
- Node.js 18+ (for Web Command Dashboard)

## 3. Running Backend (FastAPI / Uvicorn)
```bash
cd backend
pip install -r ../requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

## 4. Running Web Dashboard (React / Vite)
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your web browser. Click **Start Listening** to connect your live microphone / USB sound card audio input.
