"""
MindTrace AI behavioral analytics engine.

Implements fragmentation, dopamine loop detection, sleep debt modeling,
habit momentum tracking, projections, recovery simulation, and confidence scoring.
"""

from __future__ import annotations

from dataclasses import asdict
from typing import Dict, List, Tuple

from .models import AppUsageItem, DayUsage


SHORT_VIDEO_APPS = {
    "youtube",
    "instagram",
    "reels",
    "shorts",
    "tiktok",
    "mx",
    "moj",
    "snapchat",
}


def _safe_div(numerator: float, denominator: float) -> float:
    return numerator / denominator if denominator else 0.0


def estimate_session_frequency(unlock_count: int, app_usage_count: int) -> int:
    # A lightweight heuristic: more unlocks + more apps -> more sessions.
    return max(1, int(round(unlock_count * 0.6 + app_usage_count * 2)))


def infer_short_video_hours(app_usage: List[AppUsageItem]) -> float:
    total_minutes = 0.0
    for item in app_usage:
        app_name = item.app_name.lower()
        if any(keyword in app_name for keyword in SHORT_VIDEO_APPS):
            total_minutes += item.minutes
    return round(total_minutes / 60.0, 2)


def night_usage_level(night_minutes: float) -> str:
    if night_minutes >= 120:
        return "High"
    if night_minutes >= 45:
        return "Medium"
    return "Low"


def fragmentation_score(unlocks: int, session_frequency: int, active_minutes: float) -> float:
    # FragmentationScore = Unlocks * SessionFrequency / ActiveTime
    score = _safe_div(unlocks * session_frequency, max(active_minutes, 1))
    return round(score, 2)


def dopamine_loop_intensity(
    session_frequency: int,
    active_minutes: float,
    short_video_hours: float,
    top_app_ratio: float,
) -> int:
    # Higher frequency, short sessions, repetitive app reopening -> higher intensity.
    avg_session_duration = _safe_div(active_minutes, max(session_frequency, 1))

    frequency_score = min(session_frequency / 80, 1.0)
    short_session_score = 1.0 - min(avg_session_duration / 10.0, 1.0)
    short_video_score = min(short_video_hours / 4.0, 1.0)
    repetition_score = min(top_app_ratio / 0.7, 1.0)

    intensity = (
        frequency_score * 0.35
        + short_session_score * 0.25
        + short_video_score * 0.25
        + repetition_score * 0.15
    ) * 100

    return int(round(intensity))


def sleep_debt_level(night_minutes_avg: float, night_streak: int) -> Tuple[str, float]:
    debt_score = min(100.0, night_minutes_avg * 0.5 + night_streak * 6)
    if debt_score >= 70:
        return "High", debt_score
    if debt_score >= 35:
        return "Medium", debt_score
    return "Low", debt_score


def habit_momentum_state(risk_sequence: List[str]) -> str:
    high_streak = 0
    medium_streak = 0
    for risk in risk_sequence:
        if risk == "High":
            high_streak += 1
            medium_streak = 0
        elif risk == "Medium":
            medium_streak += 1
            high_streak = 0
        else:
            high_streak = 0
            medium_streak = 0

        if high_streak >= 3:
            return "Locked-High"
        if medium_streak >= 5:
            return "Locked-Medium"

    return "Flexible"


def attention_projection_curve(risk: str) -> List[Dict[str, int]]:
    # Exponential decay style (no ML): capacity = 100 * exp(-k * year)
    k = {"High": 0.03, "Medium": 0.02, "Low": 0.012}.get(risk, 0.02)
    curve = []
    for year in [10, 20, 30]:
        capacity = int(round(100 * (2.71828 ** (-k * year))))
        curve.append({"year": year, "capacity": max(capacity, 30)})
    return curve


def recovery_simulation(short_video_hours: float, night_minutes: float, unlocks: int) -> Dict[str, float | str]:
    reduced_short_video = max(short_video_hours * 0.6, 0)
    reduced_night = max(night_minutes * 0.6, 0)
    reduced_unlocks = max(unlocks * 0.7, 1)

    return {
        "shortVideoHours": round(reduced_short_video, 2),
        "nightUsageMinutes": round(reduced_night, 2),
        "unlockCount": int(round(reduced_unlocks)),
        "message": "Projected improvement if short-video exposure and night usage decrease for 3 weeks.",
    }


def confidence_score(days: int, risk_sequence: List[str]) -> int:
    if days <= 1:
        return 35
    changes = sum(1 for i in range(1, len(risk_sequence)) if risk_sequence[i] != risk_sequence[i - 1])
    consistency = 1 - _safe_div(changes, max(len(risk_sequence) - 1, 1))
    score = 40 + min(days * 5, 30) + consistency * 30
    return int(round(min(score, 95)))


def risk_explanation(factors: List[str]) -> str:
    if not factors:
        return "Risk drivers are minimal; stable usage signals detected."
    return "Key drivers: " + ", ".join(factors) + "."


def risk_label(short_video_hours: float, night_level: str) -> str:
    if night_level == "High" and short_video_hours > 3:
        return "High"
    if short_video_hours >= 2 or night_level == "Medium":
        return "Medium"
    return "Low"


def insight_bundle(risk: str) -> Dict[str, str]:
    if risk == "High":
        return {
            "futureImpact": "Strong attention span decline trend across 10-30 years",
            "cognitiveOverload": "High overload risk due to fragmented focus loops",
            "dopamineWarning": "Possible dopamine dependency reinforcement pattern",
            "aiSuggestion": "Reduce short-video exposure, fixed deep-work schedule, daily long-form reading",
        }
    if risk == "Medium":
        return {
            "futureImpact": "Moderate attention decline possibility in long-term pattern",
            "cognitiveOverload": "Periodic overload risk during multitasking peaks",
            "dopamineWarning": "Mild reward-loop dependency signs",
            "aiSuggestion": "Limit reels, reduce multitasking, add no-screen night window",
        }
    return {
        "futureImpact": "Low long-term attention decline risk with current pattern",
        "cognitiveOverload": "Low overload risk",
        "dopamineWarning": "No major dependency warning currently",
        "aiSuggestion": "Maintain healthy digital habits and consistent sleep timing",
    }


def analyze_days(days: List[Dict]) -> Dict:
    day_rows = []
    risk_counts = {"High": 0, "Medium": 0, "Low": 0}
    total_night_minutes = 0.0
    total_day_minutes = 0.0
    risk_sequence: List[str] = []

    night_streak = 0
    night_minutes_sum = 0.0

    for day in days:
        date = str(day.get("date", "Unknown"))
        app_usage = [
            AppUsageItem(app_name=str(item.get("appName", "Unknown")), minutes=float(item.get("minutes", 0)))
            for item in day.get("appUsage", [])
        ]
        unlocks = int(day.get("unlockCount", 0))
        night_minutes = float(day.get("nightUsageMinutes", 0))

        session_frequency = int(day.get("sessionFrequency", 0))
        if session_frequency <= 0:
            session_frequency = estimate_session_frequency(unlocks, len(app_usage))

        short_video_hours = infer_short_video_hours(app_usage)
        night_level = night_usage_level(night_minutes)

        active_minutes = sum(item.minutes for item in app_usage)
        fragmentation = fragmentation_score(unlocks, session_frequency, active_minutes)

        top_app_minutes = max((item.minutes for item in app_usage), default=0)
        top_app_ratio = _safe_div(top_app_minutes, max(active_minutes, 1))
        dopamine_intensity = dopamine_loop_intensity(
            session_frequency, active_minutes, short_video_hours, top_app_ratio
        )

        risk = risk_label(short_video_hours, night_level)
        risk_counts[risk] += 1
        risk_sequence.append(risk)

        if night_level == "High":
            night_streak += 1
        else:
            night_streak = 0

        night_minutes_sum += night_minutes
        total_night_minutes += night_minutes
        total_day_minutes += max(active_minutes - night_minutes, 0)

        insights = insight_bundle(risk)
        day_rows.append(
            {
                "date": date,
                "shortVideoHours": round(short_video_hours, 2),
                "nightUsageMinutes": round(night_minutes, 2),
                "nightUsageLevel": night_level,
                "unlockCount": unlocks,
                "sessionFrequency": session_frequency,
                "fragmentationScore": fragmentation,
                "dopamineLoopIntensity": dopamine_intensity,
                "risk": risk,
                "futureImpact": insights["futureImpact"],
                "cognitiveOverload": insights["cognitiveOverload"],
                "dopamineWarning": insights["dopamineWarning"],
                "aiSuggestion": insights["aiSuggestion"],
            }
        )

    overall_risk = "High" if risk_counts["High"] else "Medium" if risk_counts["Medium"] else "Low"
    night_avg = _safe_div(night_minutes_sum, max(len(days), 1))
    sleep_debt, sleep_score = sleep_debt_level(night_avg, night_streak)
    habit_state = habit_momentum_state(risk_sequence)
    conf_score = confidence_score(len(days), risk_sequence)

    overall_insights = insight_bundle(overall_risk)

    # --- Analytics Upgrades ---
    # 1. Risk driver breakdown (list of factors)
    risk_drivers = []
    if sleep_debt in {"High", "Medium"}:
        risk_drivers.append({"factor": "Night Usage", "level": sleep_debt, "score": sleep_score})
    if any(row["shortVideoHours"] > 3 for row in day_rows):
        risk_drivers.append({"factor": "Short Video Exposure", "level": "High", "score": max(row["shortVideoHours"] for row in day_rows)})
    if any(row["fragmentationScore"] > 18 for row in day_rows):
        risk_drivers.append({"factor": "Fragmentation", "level": "High", "score": max(row["fragmentationScore"] for row in day_rows)})
    if any(row["dopamineLoopIntensity"] > 60 for row in day_rows):
        risk_drivers.append({"factor": "Dopamine Loop", "level": "High", "score": max(row["dopamineLoopIntensity"] for row in day_rows)})

    # 2. More granular confidence: add consistency, days, and change count
    changes = sum(1 for i in range(1, len(risk_sequence)) if risk_sequence[i] != risk_sequence[i - 1])
    consistency = 1 - _safe_div(changes, max(len(risk_sequence) - 1, 1))

    explanation = risk_explanation([d["factor"] for d in risk_drivers])
    projection = attention_projection_curve(overall_risk)

    recovery = recovery_simulation(
        short_video_hours=round(_safe_div(sum(row["shortVideoHours"] for row in day_rows), len(day_rows)), 2),
        night_minutes=night_avg,
        unlocks=int(round(_safe_div(sum(row["unlockCount"] for row in day_rows), len(day_rows)), 0)),
    )

    summary = {
        "totalDaysAnalyzed": len(day_rows),
        "overallRisk": overall_risk,
        "riskDistribution": risk_counts,
        "nightVsDayUsageMinutes": {
            "Night": round(total_night_minutes, 2),
            "Day": round(total_day_minutes, 2),
        },
        "projectionTimeline": [
            {"year": item["year"], "score": item["capacity"], "label": "Projected attention capacity"}
            for item in projection
        ],
        "fragmentationScoreAvg": round(
            _safe_div(sum(row["fragmentationScore"] for row in day_rows), max(len(day_rows), 1)), 2
        ),
        "dopamineLoopIntensityAvg": int(
            round(_safe_div(sum(row["dopamineLoopIntensity"] for row in day_rows), max(len(day_rows), 1)), 0)
        ),
        "sleepDebtLevel": sleep_debt,
        "sleepDebtScore": round(sleep_score, 2),
        "habitMomentumState": habit_state,
        "confidenceScore": conf_score,
        "confidenceDetails": {
            "days": len(day_rows),
            "consistency": round(consistency, 2),
            "riskChanges": changes
        },
        "riskExplanation": explanation,
        "riskDrivers": risk_drivers,
        "futureImpact": overall_insights["futureImpact"],
        "cognitiveOverload": overall_insights["cognitiveOverload"],
        "dopamineWarning": overall_insights["dopamineWarning"],
        "aiSuggestion": overall_insights["aiSuggestion"],
        "recoverySimulation": recovery,
    }

    return {"summary": summary, "days": day_rows}
