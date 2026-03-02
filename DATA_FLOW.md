# MindTrace AI – Real-life Data Flow

## User data kaise aata hai?

```
[User ka Android Phone]
        │
        │  1. App open karta hai
        │  2. "Usage Access" permission deta hai (Settings → Special app access)
        │  3. "Collect & Analyze" button dabata hai
        ▼
[Android UsageStatsManager API]
        │
        │  - Kitne apps kitni der chaley (YouTube 120 min, Instagram 45 min, etc.)
        │  - Raat ko (11 PM - 6 AM) kitna screen time
        │  - Kitni baar phone unlock hua
        │
        │  Ye sab Android OS ka built-in API hai – koi message/photo/contact NAHI padta
        ▼
[MindTrace App – Native Code]
        │
        │  UsageCollector.java / Kotlin code:
        │  - Last 7 din ka data collect karta hai
        │  - Har din ke liye: date, appUsage[], nightUsageMinutes, unlockCount
        │
        ▼
[POST /api/ingest-usage]
        │
        │  JSON format:
        │  {
        │    "deviceId": "abc123",
        │    "days": [
        │      { "date": "2026-02-21", "appUsage": [...], "nightUsageMinutes": 95, "unlockCount": 72 }
        │    ]
        │  }
        ▼
[Flask Backend]
        │
        │  engine/analytics.py:
        │  - Fragmentation score, dopamine loop, sleep debt, risk level
        │  - Trends, streaks, recovery plan, goal progress
        │
        ▼
[JSON Response]
        │
        │  { "summary": {...}, "days": [...], "trends": {...}, "streaks": {...}, ... }
        │
        ▼
[App UI – Result dikhata hai]
```

---

## Real-life me kaise kaam karega?

| Step | Kya hota hai |
|------|--------------|
| 1 | User app install karta hai (Flutter/Capacitor) |
| 2 | App "Usage Access" permission maangta hai → user Settings me jaake enable karta hai |
| 3 | User "Analyze" dabata hai |
| 4 | App Android se last 7 din ka data nikalta hai (UsageStatsManager) |
| 5 | Data backend pe POST hota hai |
| 6 | Backend analysis karke JSON return karta hai |
| 7 | App result dikhata hai (risk, trends, suggestions) |

---

## Backend kya expect karta hai?

```json
{
  "deviceId": "optional-string",
  "days": [
    {
      "date": "YYYY-MM-DD",
      "appUsage": [
        { "appName": "YouTube", "minutes": 120 },
        { "appName": "Instagram", "minutes": 45 }
      ],
      "nightUsageMinutes": 95,
      "unlockCount": 72
    }
  ]
}
```

- `appName`: App ka naam ya package (e.g. `com.google.android.youtube` – backend "youtube" match karega)
- `nightUsageMinutes`: 11 PM – 6 AM ke andar screen time (minutes)
- `unlockCount`: Us din kitni baar phone unlock hua

---

## Flutter vs React+Capacitor

| | React + Capacitor | Flutter |
|---|------------------|---------|
| Setup | Node.js + Android Studio | Flutter SDK + Android Studio |
| Usage data | Java plugin (MindTraceUsagePlugin) | Kotlin/Java via MethodChannel |
| UI | Web (React) | Native (Dart) |
| Backend | Same API | Same API |

Dono same backend use karte hain. Flutter app bhi wahi `/api/ingest-usage` pe POST karega.
