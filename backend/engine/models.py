"""Simple data models used by MindTrace AI analytics."""

from dataclasses import dataclass
from typing import Dict, List


@dataclass
class AppUsageItem:
    app_name: str
    minutes: float


@dataclass
class DayUsage:
    date: str
    app_usage: List[AppUsageItem]
    night_usage_minutes: float
    unlock_count: int
    session_frequency: int


@dataclass
class AnalysisSummary:
    total_days: int
    overall_risk: str
    risk_distribution: Dict[str, int]
    night_vs_day_usage: Dict[str, float]
    projection_timeline: List[Dict[str, float | int | str]]
    confidence_score: int
    risk_explanation: str
    future_impact: str
    cognitive_overload: str
    dopamine_warning: str
    ai_suggestion: str
