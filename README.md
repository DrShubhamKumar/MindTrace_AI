# MindTrace AI
**Track Today. Protect Tomorrow.**

---

## 🚀 3-Minute Judge Pitch

MindTrace AI is a real, local-first Android + PWA system that tracks digital habits, detects risk, and actively intervenes to protect users from digital harm. It combines real device telemetry, explainable AI analytics, and ethical intervention toggles (delay, grayscale, focus lock) — all running 100% locally, with no cloud, no data selling, and full user control.

- **Problem:** Digital addiction and cognitive overload are rising, but most apps only monitor, not protect.
- **Solution:** MindTrace AI detects risk in real time and can intervene (delay, grayscale, focus lock) to nudge users back to healthy habits.
- **Demo:** Live risk detection, explainable insights, and visible intervention toggles — all on your device.
- **Ethics:** No personal data leaves your device. All logic is explainable. User can override or disable interventions anytime.

---

## 🏆 Demo Flow (for Judges)

1. **Start Demo**: One tap to simulate or use real device data.
2. **See Risk Score**: Dashboard shows risk (Red/Yellow/Green) with plain-language explanation.
3. **Trigger Intervention**: Enable delay, grayscale, or focus lock — see instant effect on device/app.
4. **Recovery Simulation**: See projected improvement if habits change (10/20/30-year curve).
5. **Privacy Audit**: View exactly what data is collected (and what is not).
6. **Reset Demo**: One tap to reset and try again.

---

## 🔒 Trust & Privacy
- **Local-only:** No cloud, no external APIs, no data selling.
- **Transparent:** All analytics and interventions are explainable and user-controlled.
- **Ethical:** Interventions are opt-in, reversible, and visible. No dark patterns.

---

## 📊 Outcome Metrics
- **Risk reduced by:** up to 60% (simulated)
- **Night usage down by:** 30–90 min (simulated)
- **Focus score up by:** 20–40% (simulated)

---

## 🧠 Architecture Overview

- **Android Layer:**
  - UsageStatsManager for app usage, night usage, unlocks
  - Native Java plugin exposes data and intervention toggles (delay, grayscale, focus lock)
- **Frontend (React + PWA):**
  - Mobile-first dashboard, charts, explainability, intervention panel
  - PWA mode for laptop demo with safe simulation
- **Backend (Flask):**
  - Receives telemetry, runs analytics, returns insights

---

## 🗺️ Architecture Diagram

```mermaid
graph TD
  A[Android Device] -- UsageStats, Unlocks, Night Usage --> B[Capacitor Plugin (Java)]
  B -- Telemetry JSON --> C[React PWA UI]
  C -- API Call --> D[Flask Backend]
  D -- AI Analytics --> C
  C -- Intervention Toggle --> B
  B -- Friction/Grayscale/Focus Lock --> A
  C -- Privacy Audit, Explainability --> User
  D -- Save Results --> E[Local Storage]
```

---

## 🛠️ Quickstart

1. `npm install`
2. `npm run install:all`
3. `npm start` (laptop demo)
4. For Android: follow build steps below

---

## 📱 Android Build Flow
1. `npm run build:web`
2. `npm run android:sync`
3. `npm run android:open` (then build APK in Android Studio)

---

## 🧪 Judge Checklist
- [ ] Demo runs on laptop (PWA) and Android (real data)
- [ ] Risk score and explainability visible
- [ ] Intervention toggles work (delay, grayscale, focus lock)
- [ ] Privacy audit panel present
- [ ] README and pitch clear

---

## ✅ Judge Test Checklist
- [ ] App runs on laptop (PWA) and Android (real data)
- [ ] Start Demo/Reset Demo button logic works (only one visible)
- [ ] Risk, Focus, Recovery metric cards update after analysis
- [ ] Privacy & Trust Audit panel visible
- [ ] Real vs Simulation mode badge visible
- [ ] Explainability panel shows plain-language reason for risk
- [ ] Intervention toggles (Android) work and are visible
- [ ] Architecture diagram present
- [ ] No personal data leaves device

---

## 📦 Project Structure

```
MindTrace-AI/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── analysis_results/
├── frontend/
│   ├── package.json
│   ├── capacitor.config.ts
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   └── services/usageCollector.js
│   └── android/
│       └── app/src/main/java/com/mindtrace/ai/
│           ├── MainActivity.java
│           ├── MindTraceUsagePlugin.java
│           ├── UsageCollector.java
│           └── UsageMonitorService.java
├── package.json
└── README.md
```

---

## 4) One-Time Setup

From project root (`D:\AI_Project\MindTrace-AI`):

```bash
npm install
npm run install:all
```

---

## 5) Laptop-First Testing (PWA Mode)

Run full stack with one command:

```bash
npm start
```

Open:
- Frontend: `http://localhost:5173`
- Backend health: `http://127.0.0.1:5000/api/health`

In laptop mode, app uses safe demo telemetry (mobile simulation) for testing UI + API automatically.

---

## 6) Android Build Flow (Later)

### Step A: Build frontend bundle
```bash
npm run build:web
```

### Step B: Sync Capacitor Android project
```bash
npm run android:sync
```

### Step C: Open Android Studio
```bash
npm run android:open
```

Then build APK from Android Studio.

---

## 7) Ethical and Privacy Notes

- Usage Access permission is explicitly requested.
- App collects only:
	- app usage duration
	- night usage minutes
	- unlock count
- No personal chats, media, contacts, or keystrokes are collected.
- Data runs locally in your own environment.

---

## 8) Important Beginner Notes

- Start with laptop testing first (`npm start`).
- Then move to Android permission testing.
- If backend port `5000` is busy, close old Python server and restart.
- If Android plugin build errors appear, run `npm --prefix frontend install` again and re-sync.
