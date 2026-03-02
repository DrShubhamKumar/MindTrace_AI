"""Demo telemetry generator for PWA simulation mode."""

from __future__ import annotations

from datetime import datetime, timedelta
from random import randint, choice


APP_SETS = [
    ["YouTube", "Instagram", "Chrome", "WhatsApp"],
    ["YouTube", "Instagram", "Telegram", "Reddit"],
    ["YouTube", "Chrome", "LinkedIn", "Gmail"],
    ["YouTube", "Instagram", "Snapchat", "Spotify"],
]


def _day_template(date_str: str, apps: list[str], night_minutes: int, unlocks: int) -> dict:
    app_usage = []
    for app_name in apps:
        minutes = randint(20, 120) if app_name in {"YouTube", "Instagram", "Snapchat"} else randint(10, 60)
        app_usage.append({"appName": app_name, "minutes": minutes})

    session_frequency = max(18, int(unlocks * 0.7))
    return {
        "date": date_str,
        "appUsage": app_usage,
        "nightUsageMinutes": night_minutes,
        "unlockCount": unlocks,
        "sessionFrequency": session_frequency,
    }


def generate_demo_days(days: int = 7) -> list[dict]:
    today = datetime.now().date()
    output = []
    for offset in range(days - 1, -1, -1):
        date_str = (today - timedelta(days=offset)).isoformat()
        apps = choice(APP_SETS)
        night_minutes = randint(25, 140)
        unlocks = randint(35, 110)
        output.append(_day_template(date_str, apps, night_minutes, unlocks))
    return output
