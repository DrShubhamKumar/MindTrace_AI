"""
MindTrace AI - Flask Backend

Modular backend that receives mobile telemetry, runs behavioral analytics,
and returns dashboard-ready JSON for PWA/Android app.
"""

from pathlib import Path
from datetime import datetime
import json
import csv
import io

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS

from engine.analytics import analyze_days
from engine.simulator import generate_demo_days
from engine.insights import (
    compute_trends,
    compute_streaks,
    build_recovery_plan,
    check_goals,
)


app = Flask(__name__)
CORS(app)


# ---------------------------------
# Folder to save internal JSON logs
# ---------------------------------
BASE_DIR = Path(__file__).resolve().parent
RESULTS_DIR = BASE_DIR / "analysis_results"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)
GOALS_FILE = RESULTS_DIR / "user_goals.json"
SIMULATION_ENABLED = True


def _load_goals() -> dict:
    if not GOALS_FILE.exists():
        return {}
    try:
        return json.loads(GOALS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_goals(goals: dict) -> None:
    GOALS_FILE.write_text(json.dumps(goals, indent=2), encoding="utf-8")


@app.get("/api/health")
def health_check():
    """Simple endpoint to verify backend is running."""
    return jsonify({"status": "ok", "service": "MindTrace AI backend"})


@app.get("/api/demo-snapshot")
def demo_snapshot():
    """Demo data for laptop testing when Android usage permissions are not available."""
    if not SIMULATION_ENABLED:
        return jsonify({"error": "Simulation mode disabled."}), 403
    return jsonify({"days": generate_demo_days()})


@app.get("/api/simulation-status")
def simulation_status():
    return jsonify({"enabled": SIMULATION_ENABLED})


@app.post("/api/simulation-toggle")
def simulation_toggle():
    payload = request.get_json(silent=True) or {}
    enabled = bool(payload.get("enabled", True))
    global SIMULATION_ENABLED
    SIMULATION_ENABLED = enabled
    return jsonify({"enabled": SIMULATION_ENABLED})


@app.post("/api/ingest-usage")
def ingest_usage_data():
    """
    Receives usage telemetry from Android/Web app.

    Expected JSON format:
    {
      "deviceId": "abc",
      "days": [
        {
          "date": "YYYY-MM-DD",
          "appUsage": [{"appName": "YouTube", "minutes": 120}],
          "nightUsageMinutes": 95,
          "unlockCount": 72
        }
      ]
    }
    """
    payload = request.get_json(silent=True)
    if not payload:
        return jsonify({"error": "Invalid JSON payload."}), 400

    days = payload.get("days", [])
    if not isinstance(days, list) or len(days) == 0:
        return jsonify({"error": "Payload must include a non-empty 'days' list."}), 400

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    raw_payload_path = RESULTS_DIR / f"raw_usage_{timestamp}.json"
    raw_payload_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    response_payload = analyze_days(days)
    summary = response_payload.get("summary", {})
    day_rows = response_payload.get("days", [])

    # Attach smart insights
    response_payload["trends"] = compute_trends(day_rows)
    response_payload["streaks"] = compute_streaks(day_rows, summary)
    response_payload["recoveryPlan"] = build_recovery_plan(summary, day_rows)
    goals = _load_goals()
    response_payload["goalProgress"] = check_goals(summary, day_rows, goals)

    latest_result_path = RESULTS_DIR / "latest_analysis.json"
    latest_result_path.write_text(json.dumps(response_payload, indent=2), encoding="utf-8")

    history_path = RESULTS_DIR / f"analysis_{timestamp}.json"
    history_path.write_text(json.dumps(response_payload, indent=2), encoding="utf-8")

    return jsonify(response_payload)


# ---------------------------------
# Goals API
# ---------------------------------
@app.get("/api/goals")
def get_goals():
    return jsonify(_load_goals())


@app.post("/api/goals")
def post_goals():
    payload = request.get_json(silent=True) or {}
    goals = {
        "maxShortVideoHours": payload.get("maxShortVideoHours"),
        "maxNightUsageMinutes": payload.get("maxNightUsageMinutes"),
        "maxUnlocksPerDay": payload.get("maxUnlocksPerDay"),
    }
    goals = {k: (int(v) if v is not None and k == "maxUnlocksPerDay" else (float(v) if v is not None else None)) for k, v in goals.items()}
    _save_goals(goals)
    return jsonify(goals)


# ---------------------------------
# Export & History
# ---------------------------------
@app.get("/api/export")
def export_latest():
    """Export latest analysis as JSON or CSV (query: ?format=csv)."""
    path = RESULTS_DIR / "latest_analysis.json"
    if not path.exists():
        return jsonify({"error": "No analysis available. Run analysis first."}), 404
    data = json.loads(path.read_text(encoding="utf-8"))
    fmt = request.args.get("format", "json").lower()
    if fmt == "csv":
        rows = data.get("days", [])
        if not rows:
            return jsonify({"error": "No daily data to export."}), 404
        out = io.StringIO()
        writer = csv.writer(out)
        writer.writerow(["date", "shortVideoHours", "nightUsageMinutes", "nightUsageLevel", "unlockCount", "risk", "aiSuggestion"])
        for r in rows:
            writer.writerow([
                r.get("date"),
                r.get("shortVideoHours"),
                r.get("nightUsageMinutes"),
                r.get("nightUsageLevel"),
                r.get("unlockCount"),
                r.get("risk"),
                (r.get("aiSuggestion") or "")[:200],
            ])
        buf = io.BytesIO(out.getvalue().encode("utf-8"))
        return send_file(buf, mimetype="text/csv", as_attachment=True, download_name="mindtrace_export.csv")
    return jsonify(data)


@app.get("/api/history")
def list_history():
    """List past analysis timestamps (filenames)."""
    files = sorted(RESULTS_DIR.glob("analysis_*.json"), key=lambda p: p.name, reverse=True)
    entries = [{"id": f.stem.replace("analysis_", ""), "file": f.name} for f in files[:30]]
    return jsonify({"entries": entries})


if __name__ == "__main__":
    # host=0.0.0.0 lets frontend access backend locally
    app.run(host="0.0.0.0", port=5000, debug=True)
