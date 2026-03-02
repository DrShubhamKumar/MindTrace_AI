# MindTrace AI Backend

## API Design

### GET /api/health
Returns backend status.

### GET /api/demo-snapshot
Returns demo telemetry for PWA testing (if simulation enabled).

### GET /api/simulation-status
Returns whether simulation mode is enabled.

### POST /api/simulation-toggle
Body: {"enabled": true | false}
Turns simulation mode on or off.

### POST /api/ingest-usage
Receives usage telemetry and returns full AI analysis.

Expected JSON:
{
  "deviceId": "abc",
  "days": [
    {
      "date": "YYYY-MM-DD",
      "appUsage": [{"appName": "YouTube", "minutes": 120}],
      "nightUsageMinutes": 95,
      "unlockCount": 72,
      "sessionFrequency": 55
    }
  ]
}

## Core Modules

- engine/analytics.py
  - Fragmentation engine
  - Dopamine loop detector
  - Sleep-cognition debt model
  - Habit momentum tracker
  - Future attention projection engine
  - Recovery simulation engine
  - Confidence scoring
  - Risk explanation generator

- engine/simulator.py
  - Demo telemetry generator with realistic usage patterns

## Notes

- All data is local-only.
- No external APIs, no ML training.
- JSON outputs are compatible with the MindTrace AI dashboard.
