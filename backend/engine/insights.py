"""
Smart insights: trends, streaks, comparison, recovery plan, and goal progress.
"""

from __future__ import annotations

from typing import Dict, List, Any


def _safe_div(a: float, b: float) -> float:
    return a / b if b else 0.0


def compute_trends(days: List[Dict]) -> Dict[str, Any]:
    """Week-over-week style trends from daily data (first half vs second half)."""
    if not days or len(days) < 2:
        return {"available": False, "message": "Need at least 2 days for trends."}

    n = len(days)
    mid = n // 2
    first_half = days[:mid]
    second_half = days[mid:]

    def avg(rows: List[Dict], key: str) -> float:
        return _safe_div(sum(r.get(key, 0) for r in rows), len(rows))

    sv_first = avg(first_half, "shortVideoHours")
    sv_second = avg(second_half, "shortVideoHours")
    night_first = avg(first_half, "nightUsageMinutes")
    night_second = avg(second_half, "nightUsageMinutes")
    unlocks_first = avg(first_half, "unlockCount")
    unlocks_second = avg(second_half, "unlockCount")

    def trend_label(current: float, previous: float) -> str:
        if current > previous * 1.15:
            return "up"
        if current < previous * 0.85:
            return "down"
        return "stable"

    return {
        "available": True,
        "periods": {"first": f"{len(first_half)} days", "second": f"{len(second_half)} days"},
        "shortVideoHours": {
            "first": round(sv_first, 2),
            "second": round(sv_second, 2),
            "trend": trend_label(sv_second, sv_first),
            "changePercent": round(_safe_div(sv_second - sv_first, sv_first) * 100, 1) if sv_first else 0,
        },
        "nightUsageMinutes": {
            "first": round(night_first, 2),
            "second": round(night_second, 2),
            "trend": trend_label(night_second, night_first),
            "changePercent": round(_safe_div(night_second - night_first, night_first) * 100, 1) if night_first else 0,
        },
        "unlockCount": {
            "first": round(unlocks_first, 1),
            "second": round(unlocks_second, 1),
            "trend": trend_label(unlocks_second, unlocks_first),
            "changePercent": round(_safe_div(unlocks_second - unlocks_first, unlocks_first) * 100, 1) if unlocks_first else 0,
        },
    }


def compute_streaks(days: List[Dict], summary: Dict) -> Dict[str, Any]:
    """Low-risk streak, best day, and achievement badges."""
    risk_order = {"Low": 0, "Medium": 1, "High": 2}
    current_low_streak = 0
    max_low_streak = 0
    for row in days:
        r = row.get("risk", "Medium")
        if r == "Low":
            current_low_streak += 1
            max_low_streak = max(max_low_streak, current_low_streak)
        else:
            current_low_streak = 0

    # Best day = lowest risk, then lowest short video + night usage
    best_day = None
    best_score = 999999
    for row in days:
        score = risk_order.get(row.get("risk", "Medium"), 1) * 1000
        score += row.get("shortVideoHours", 0) * 10 + row.get("nightUsageMinutes", 0) / 10
        if score < best_score:
            best_score = score
            best_day = row

    achievements = []
    if summary.get("overallRisk") == "Low":
        achievements.append({"id": "low_risk_week", "label": "Low risk week", "icon": "🛡️"})
    if max_low_streak >= 3:
        achievements.append({"id": "streak_3", "label": f"{max_low_streak} days low risk streak", "icon": "🔥"})
    if summary.get("sleepDebtLevel") == "Low":
        achievements.append({"id": "sleep_ok", "label": "Sleep debt under control", "icon": "😴"})
    avg_frag = summary.get("fragmentationScoreAvg") or 0
    if avg_frag < 12:
        achievements.append({"id": "focused", "label": "Focused usage", "icon": "🎯"})
    if summary.get("totalDaysAnalyzed", 0) >= 7:
        achievements.append({"id": "week_data", "label": "Full week tracked", "icon": "📊"})

    return {
        "currentLowRiskStreak": current_low_streak,
        "maxLowRiskStreak": max_low_streak,
        "bestDay": best_day,
        "achievements": achievements,
    }


def build_recovery_plan(summary: Dict, days: List[Dict]) -> List[Dict[str, str]]:
    """Actionable checklist from risk factors and AI suggestion."""
    actions = []
    s = summary
    if s.get("overallRisk") == "High":
        actions.append({"id": "cut_short_video", "title": "Limit short-form video to under 2 hours/day", "priority": "high"})
        actions.append({"id": "no_screen_90", "title": "No screen 90 min before sleep", "priority": "high"})
        actions.append({"id": "deep_work_block", "title": "Add one 2-hour deep-work block daily", "priority": "medium"})
    if s.get("sleepDebtLevel") in ("High", "Medium"):
        actions.append({"id": "night_cap", "title": "Cap night usage to 30 minutes", "priority": "high"})
    if (s.get("dopamineLoopIntensityAvg") or 0) > 50:
        actions.append({"id": "reduce_unlocks", "title": "Reduce phone unlocks (batch check 2–3 times)", "priority": "medium"})
    if (s.get("fragmentationScoreAvg") or 0) > 15:
        actions.append({"id": "single_task", "title": "Single-tasking: one app for 25 min then break", "priority": "medium"})
    if s.get("aiSuggestion"):
        actions.append({"id": "ai_tip", "title": s["aiSuggestion"][:120] + ("..." if len(s.get("aiSuggestion", "")) > 120 else ""), "priority": "low"})
    if not actions:
        actions.append({"id": "maintain", "title": "Keep current healthy habits", "priority": "low"})
    return actions


def check_goals(summary: Dict, days: List[Dict], goals: Dict) -> Dict[str, Any]:
    """Compare current usage against user-set goals; return progress and status."""
    max_sv = goals.get("maxShortVideoHours")
    max_night = goals.get("maxNightUsageMinutes")
    max_unlocks = goals.get("maxUnlocksPerDay")
    if max_sv is None and max_night is None and max_unlocks is None:
        return {"set": False, "message": "No goals set."}

    avg_sv = _safe_div(sum(d.get("shortVideoHours", 0) for d in days), len(days)) if days else 0
    avg_night = _safe_div(sum(d.get("nightUsageMinutes", 0) for d in days), len(days)) if days else 0
    avg_unlocks = _safe_div(sum(d.get("unlockCount", 0) for d in days), len(days)) if days else 0

    results = []
    if max_sv is not None:
        status = "ok" if avg_sv <= max_sv else "over"
        results.append({
            "goal": "Short video",
            "target": f"≤ {max_sv} hrs/day",
            "actual": round(avg_sv, 2),
            "status": status,
            "percent": round(min(100, _safe_div(avg_sv, max_sv) * 100), 0),
        })
    if max_night is not None:
        status = "ok" if avg_night <= max_night else "over"
        results.append({
            "goal": "Night usage",
            "target": f"≤ {max_night} min",
            "actual": round(avg_night, 0),
            "status": status,
            "percent": round(min(100, _safe_div(avg_night, max_night) * 100), 0),
        })
    if max_unlocks is not None:
        status = "ok" if avg_unlocks <= max_unlocks else "over"
        results.append({
            "goal": "Unlocks",
            "target": f"≤ {max_unlocks}/day",
            "actual": round(avg_unlocks, 0),
            "status": status,
            "percent": round(min(100, _safe_div(avg_unlocks, max_unlocks) * 100), 0),
        })

    all_ok = all(r["status"] == "ok" for r in results)
    return {
        "set": True,
        "goals": results,
        "allMet": all_ok,
        "summary": "All goals met!" if all_ok else "Some goals need attention.",
    }
