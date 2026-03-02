import { useEffect, useMemo, useState } from "react";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  PointElement,
  LineElement,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import { Capacitor } from "@capacitor/core";
import { requestUsageSnapshot, requestUsagePermission } from "./services/usageCollector";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  PointElement,
  LineElement,
  LinearScale,
  Tooltip,
  Legend
);

const API_BASE = "http://127.0.0.1:5000/api";
const API_URL = `${API_BASE}/ingest-usage`;
const DEMO_URL = `${API_BASE}/demo-snapshot`;

const THEME_STORAGE_KEY = "mindtrace-theme";

function riskBadgeStyle(risk) {
  if (risk === "High") return "risk-badge-high border px-3 py-1 rounded-full text-xs font-semibold";
  if (risk === "Medium") return "risk-badge-medium border px-3 py-1 rounded-full text-xs font-semibold";
  return "risk-badge-low border px-3 py-1 rounded-full text-xs font-semibold";
}

function overallRiskCardStyle(risk) {
  if (risk === "High") return "risk-card-high";
  if (risk === "Medium") return "risk-card-medium";
  return "risk-card-low";
}

function getChartThemeOptions(theme) {
  const isDark = theme === "dark";
  const textColor = isDark ? "#94a3b8" : "#475569";
  const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(148,163,184,0.2)";
  return {
    responsive: true,
    plugins: { legend: { position: "top", labels: { color: textColor } } },
    scales: {
      x: { ticks: { color: textColor }, grid: { color: gridColor } },
      y: { ticks: { color: textColor }, grid: { color: gridColor } },
    },
  };
}

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "light" || saved === "dark" ? saved : "dark";
    } catch {
      return "dark";
    }
  });
  const [activeTab, setActiveTab] = useState("overview");
  const [screen, setScreen] = useState("overview"); // overview | explain | settings
  const [goals, setGoals] = useState({ maxShortVideoHours: null, maxNightUsageMinutes: null, maxUnlocksPerDay: null });
  const [goalsFetched, setGoalsFetched] = useState(false);
  const [exportStatus, setExportStatus] = useState("");

  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_) {}
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  const chartThemeOptions = useMemo(() => getChartThemeOptions(theme), [theme]);

  useEffect(() => {
    if (goalsFetched) return;
    fetch(`${API_BASE}/goals`)
      .then((r) => r.json())
      .then((g) => {
        setGoals(g);
        setGoalsFetched(true);
      })
      .catch(() => setGoalsFetched(true));
  }, [goalsFetched]);

  async function saveGoals(newGoals) {
    const res = await fetch(`${API_BASE}/goals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newGoals),
    });
    const g = await res.json();
    setGoals(g);
  }

  async function handleExport(format = "json") {
    setExportStatus("Exporting...");
    try {
      const url = `${API_BASE}/export?format=${format}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Export failed");
      }
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = format === "csv" ? "mindtrace_export.csv" : "mindtrace_export.json";
      a.click();
      URL.revokeObjectURL(a.href);
      setExportStatus("Downloaded!");
      setTimeout(() => setExportStatus(""), 2000);
    } catch (e) {
      setExportStatus(e.message || "Export failed");
    }
  }

  const barChartData = useMemo(() => {
    if (!result) {
      return null;
    }
    const distribution = result.summary.riskDistribution || { High: 0, Medium: 0, Low: 0 };
    return {
      labels: ["High", "Medium", "Low"],
      datasets: [
        {
          label: "Number of Users",
          data: [distribution.High, distribution.Medium, distribution.Low],
          backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"],
        },
      ],
    };
  }, [result]);

  const pieChartData = useMemo(() => {
    if (!result) {
      return null;
    }

    const usage = result.summary.nightVsDayUsageMinutes || { Night: 0, Day: 0 };
    return {
      labels: ["Night Usage", "Day Usage"],
      datasets: [
        {
          label: "Minutes",
          data: [usage.Night, usage.Day],
          backgroundColor: ["#7c3aed", "#38bdf8"],
          borderColor: ["#ffffff", "#ffffff", "#ffffff"],
          borderWidth: 2,
        },
      ],
    };
  }, [result]);

  const timelineChartData = useMemo(() => {
    if (!result) {
      return null;
    }

    const timeline = result.summary.projectionTimeline || [];
    return {
      labels: timeline.map((point) => `${point.year}Y`),
      datasets: [
        {
          label: "Projected Attention Capacity",
          data: timeline.map((point) => point.score),
          fill: false,
          borderColor: "#a78bfa",
          backgroundColor: "#a78bfa",
          tension: 0.25,
        },
      ],
    };
  }, [result]);

  const trendsChartData = useMemo(() => {
    if (!result?.days?.length) return null;
    const days = result.days;
    return {
      labels: days.map((d) => d.date?.slice(5) || d.date),
      datasets: [
        { label: "Short video (hrs)", data: days.map((d) => d.shortVideoHours), borderColor: "#f59e0b", backgroundColor: "rgba(245,158,11,0.2)", fill: true, tension: 0.3 },
        { label: "Night usage (min)", data: days.map((d) => d.nightUsageMinutes), borderColor: "#7c3aed", backgroundColor: "rgba(124,58,237,0.2)", fill: true, tension: 0.3 },
      ],
    };
  }, [result]);

  async function runAnalysis(snapshotPayload) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(snapshotPayload),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Analysis failed.");
    }

    setResult(payload);
  }

  async function handleAutoAnalyze() {
    setErrorMessage("");

    setIsLoading(true);
    try {
      if (isNativeAndroid) {
        const permission = await requestUsagePermission();
        setPermissionGranted(permission.granted);

        if (!permission.granted) {
          throw new Error("Usage Access permission not granted. Please enable it in Android settings.");
        }

        const snapshot = await requestUsageSnapshot();
        await runAnalysis(snapshot);
      } else {
        const demoResponse = await fetch(DEMO_URL);
        const demoPayload = await demoResponse.json();
        await runAnalysis({ deviceId: "laptop-web-test", ...demoPayload });
      }
    } catch (error) {
      setResult(null);
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  const summary = result?.summary ?? {};
  const days = result?.days ?? [];
  const trends = result?.trends ?? {};
  const streaks = result?.streaks ?? {};
  const recoveryPlan = result?.recoveryPlan ?? [];
  const goalProgress = result?.goalProgress ?? {};

  return (
    <div className="min-h-screen soft-grid">
      <div className="mx-auto min-h-screen w-full max-w-md px-4 py-6 pb-24 md:max-w-6xl md:pb-6">
        <header className="glass theme-border mb-10 grid gap-6 rounded-3xl border p-6 shadow-2xl md:grid-cols-[1.2fr_0.8fr]">
          <div className="fade-up">
            <p className="text-xs uppercase tracking-[0.3em] theme-accent">MindTrace AI</p>
            <h1 className="headline theme-text mt-3 text-3xl font-semibold md:text-4xl">
              Track Today. Protect Tomorrow.
            </h1>
            <p className="theme-text-secondary mt-3 text-sm md:text-base">
              Automatic attention-risk insights from mobile usage patterns. No surveys, no manual uploads.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                className={`rounded-full border px-3 py-1 font-semibold shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-400 ${theme === "light" ? "bg-green-100 text-green-700 border-green-300" : "bg-green-900/30 text-green-200 border-green-500/40"}`}
                title="All analytics and interventions are explainable, opt-in, and user-controlled."
                aria-label="Ethical by design"
                tabIndex={0}
              >
                Ethical by design
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-1 font-semibold shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400 ${theme === "light" ? "bg-blue-100 text-blue-700 border-blue-300" : "bg-blue-900/30 text-blue-200 border-blue-500/40"}`}
                title="No cloud, no external APIs, no data selling."
                aria-label="Local-first"
                tabIndex={0}
              >
                Local-first
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-1 font-semibold shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400 ${theme === "light" ? "bg-yellow-100 text-yellow-700 border-yellow-300" : "bg-yellow-900/30 text-yellow-200 border-yellow-500/40"}`}
                title="Runs on both Android (real data) and PWA (simulation mode)"
                aria-label="Android + PWA"
                tabIndex={0}
              >
                Android + PWA
              </button>
            </div>
          </div>
          <div className="glass flex flex-col justify-between rounded-2xl p-5 text-sm theme-text-secondary">
            <p className="theme-text-muted">Status</p>
            <p className="theme-text mt-2 text-lg font-semibold">
              {isNativeAndroid ? "Android Telemetry" : "Laptop PWA Simulation"}
            </p>
            <p className="mt-2 text-xs theme-text-muted">
              {isNativeAndroid
                ? "UsageStats permission required for automatic tracking."
                : "Demo telemetry generates mobile-like signals for testing."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="theme-btn-secondary rounded-full px-4 py-1.5 text-xs font-semibold transition"
              >
                Theme: {theme === "dark" ? "Dark" : "Light"}
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-1 text-xs font-semibold shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400 ${theme === "light" ? (isNativeAndroid ? "bg-green-100 text-green-700 border-green-300" : "bg-blue-100 text-blue-700 border-blue-300") : (isNativeAndroid ? "bg-green-900/30 text-green-200 border-green-500/40" : "bg-blue-900/30 text-blue-200 border-blue-500/40")}`}
                title={isNativeAndroid ? "Android device: real usage data" : "PWA mode: simulation for demo/testing"}
                aria-label={isNativeAndroid ? "Mode: Android" : "Mode: PWA"}
                tabIndex={0}
              >
                Mode: {isNativeAndroid ? "Android" : "PWA"}
              </button>
              <div className="hidden gap-1 md:flex">
                <button type="button" onClick={() => setScreen("overview")} className={`rounded-full px-3 py-1.5 text-xs ${screen === "overview" ? "bg-[var(--accent-500)]/20 theme-accent" : "theme-text-muted hover:theme-text-secondary"}`}>Overview</button>
                <button type="button" onClick={() => setScreen("explain")} className={`rounded-full px-3 py-1.5 text-xs ${screen === "explain" ? "bg-[var(--accent-500)]/20 theme-accent" : "theme-text-muted hover:theme-text-secondary"}`}>Explain</button>
                <button type="button" onClick={() => setScreen("settings")} className={`rounded-full px-3 py-1.5 text-xs ${screen === "settings" ? "bg-[var(--accent-500)]/20 theme-accent" : "theme-text-muted hover:theme-text-secondary"}`}>Settings</button>
              </div>
            </div>
          </div>
        </header>
        <div className="mb-6 flex justify-center">
          <span className={`px-4 py-2 rounded-full font-semibold text-sm shadow-md ${isNativeAndroid ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-blue-100 text-blue-700 border border-blue-300'}`}
            >
            {isNativeAndroid ? 'REAL DEVICE MODE: Android UsageStats' : 'SIMULATION MODE: PWA Demo'}
          </span>
        </div>
        <section className="mb-6 flex justify-center">
          <div className="glass theme-border rounded-2xl border p-4 max-w-xl w-full">
            <h3 className="theme-text text-base font-semibold mb-2">Privacy & Trust Audit</h3>
            <ul className="theme-text-secondary text-sm list-disc pl-5 space-y-1">
              <li>All data stays on your device. No cloud, no external APIs.</li>
              <li>Only collects: app usage duration, night usage, unlock count.</li>
              <li>No access to messages, media, contacts, or keystrokes.</li>
              <li>Interventions are opt-in, reversible, and visible.</li>
              <li>Analytics and interventions are fully explainable.</li>
            </ul>
          </div>
        </section>
        {/* Demo control button logic */}
        <div className="mb-6 flex flex-wrap gap-4 justify-center">
          {!result ? (
            <button
              type="button"
              onClick={handleAutoAnalyze}
              disabled={isLoading}
              className="btn-primary rounded-lg px-6 py-2 font-semibold text-base shadow-md"
            >
              {isLoading ? "Analyzing..." : "Start Demo"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setResult(null); setErrorMessage(""); }}
              className="btn-secondary rounded-lg px-6 py-2 font-semibold text-base shadow-md"
            >
              Reset Demo
            </button>
          )}
        </div>

        {screen === "explain" && (
          <section className="glass fade-up mb-8 rounded-2xl p-6">
            <h2 className="theme-text text-xl font-semibold">Understand Your Metrics</h2>
            <div className="theme-text-secondary mt-4 space-y-6 text-sm">
              <div>
                <h3 className="font-semibold theme-accent">Fragmentation Score</h3>
                <p className="mt-1">How often you switch between apps and unlock your phone. Higher = more scattered attention. Aim for &lt; 15.</p>
              </div>
              <div>
                <h3 className="font-semibold theme-accent">Dopamine Loop Intensity</h3>
                <p className="mt-1">Signals of reward-driven, repetitive checking (short sessions, reels/shorts). Lower is better for long-term focus.</p>
              </div>
              <div>
                <h3 className="font-semibold theme-accent">Sleep Debt</h3>
                <p className="mt-1">Based on night-time screen usage. High night usage hurts sleep and next-day attention.</p>
              </div>
              <div>
                <h3 className="font-semibold theme-accent">Habit Momentum</h3>
                <p className="mt-1">Locked-High/Medium means several days of elevated risk in a row; Flexible means your pattern varies and is easier to improve.</p>
              </div>
              <div>
                <h3 className="font-semibold theme-accent">Projection (10–30 years)</h3>
                <p className="mt-1">Rough estimate of attention capacity if current habits continue. Not medical advice—use as motivation to build better habits.</p>
              </div>
            </div>
          </section>
        )}

        {screen === "settings" && (
          <section className="glass fade-up mb-8 rounded-2xl p-6">
            <h2 className="theme-text text-xl font-semibold">Settings</h2>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="theme-text-muted">Theme</p>
                <button type="button" onClick={toggleTheme} className="theme-btn-secondary mt-1 rounded-lg px-4 py-2">
                  {theme === "dark" ? "Dark" : "Light"}
                </button>
              </div>
              <div>
                <p className="theme-text-muted">Export data</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => handleExport("json")} className="theme-btn-secondary rounded-lg px-4 py-2">
                    Export JSON
                  </button>
                  <button type="button" onClick={() => handleExport("csv")} className="theme-btn-secondary rounded-lg px-4 py-2">
                    Export CSV
                  </button>
                </div>
                {exportStatus && <p className="mt-2 theme-accent">{exportStatus}</p>}
              </div>
              <div className="theme-card-elevated theme-border rounded-lg border p-3 theme-text-secondary">
                <p className="theme-text font-medium">Daily goals</p>
                <p className="mt-1">Set limits in the Overview screen under &quot;Goals&quot;. They are saved on the server and used after each analysis.</p>
              </div>
            </div>
          </section>
        )}

        {screen === "overview" && (
        <>
        {/* Removed duplicate Start Demo button here. Only top-level demo control remains. */}
        <section className="mb-8 grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
          <div className="glass rounded-2xl p-6 fade-up">
            <h2 className="theme-text text-lg font-semibold">Automatic Device Analysis</h2>
            <p className="theme-text-secondary mt-2 text-sm">
              {isNativeAndroid
                ? "Android mode: UsageStats API data is collected securely after permission."
                : "PWA mode: Uses built-in demo telemetry to validate the AI dashboard."}
            </p>

            <div className="theme-card-elevated theme-border mt-4 rounded-lg border p-4 text-sm theme-text-secondary">
              <p className="theme-text font-semibold">Ethical & Privacy Notice</p>
              <p className="mt-2">
                MindTrace AI collects only app usage duration, night usage, and unlock counts. No personal messages,
                media, or contacts are collected. Data stays local to your own setup.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
              <button
                type="button"
                onClick={handleAutoAnalyze}
                disabled={isLoading}
                className="btn-primary rounded-lg px-5 py-2.5 font-semibold transition"
              >
                {isLoading ? "Analyzing..." : "Collect & Analyze Automatically"}
              </button>
              {isNativeAndroid ? (
                <span className="text-xs theme-text-muted">
                  Permission Status: {permissionGranted ? "Granted" : "Not granted"}
                </span>
              ) : (
                <span className="text-xs theme-text-muted">Testing Mode: PWA simulation enabled</span>
              )}
            </div>

            {errorMessage ? <p className="mt-4 text-[var(--risk-400)]">{errorMessage}</p> : null}
          </div>

          <div className="glass rounded-2xl p-6 fade-up">
            <h3 className="text-sm uppercase tracking-[0.2em] theme-text-muted">Dashboard Goals</h3>
            <ul className="theme-text-secondary mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 rounded-full bg-[var(--accent-400)]" />
                Track short-video exposure patterns automatically.
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 rounded-full bg-[var(--accent-400)]" />
                Detect night usage and screen-unlock spikes.
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 rounded-full bg-[var(--accent-400)]" />
                Generate prevention guidance for long-term focus health.
              </li>
            </ul>
          </div>
        </section>

        <section className="glass mb-8 rounded-2xl p-6 fade-up">
          <h3 className="theme-text text-lg font-semibold">Daily Goals</h3>
          <p className="mt-1 text-sm theme-text-muted">Set limits; we’ll show progress after each analysis.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs theme-text-muted">Max short video (hrs/day)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 2"
                value={goals.maxShortVideoHours ?? ""}
                onChange={(e) => setGoals((g) => ({ ...g, maxShortVideoHours: e.target.value ? parseFloat(e.target.value) : null }))}
                className="theme-input mt-1 w-full rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs theme-text-muted">Max night usage (min)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 30"
                value={goals.maxNightUsageMinutes ?? ""}
                onChange={(e) => setGoals((g) => ({ ...g, maxNightUsageMinutes: e.target.value ? parseInt(e.target.value, 10) : null }))}
                className="theme-input mt-1 w-full rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs theme-text-muted">Max unlocks/day</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 60"
                value={goals.maxUnlocksPerDay ?? ""}
                onChange={(e) => setGoals((g) => ({ ...g, maxUnlocksPerDay: e.target.value ? parseInt(e.target.value, 10) : null }))}
                className="theme-input mt-1 w-full rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <button type="button" onClick={() => saveGoals(goals)} className="btn-primary mt-4 rounded-lg px-4 py-2 text-sm font-medium">
            Save goals
          </button>
          {goalProgress.set && result && (
            <div className="theme-card-elevated theme-border mt-4 rounded-lg border p-4">
              <p className="theme-text text-sm font-medium">{goalProgress.summary}</p>
              <ul className="theme-text-secondary mt-2 space-y-2 text-sm">
                {goalProgress.goals?.map((g, i) => (
                  <li key={i} className="flex justify-between">
                    <span>{g.goal}: {g.target}</span>
                    <span className={g.status === "ok" ? "text-[var(--success-400)]" : "text-[var(--warn-400)]"}>
                      {g.actual} {g.status === "ok" ? "✓" : "— over"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {result ? (
          <>
            <section
              className={`mb-8 rounded-3xl p-6 shadow-2xl ${overallRiskCardStyle(
                summary.overallRisk
              )}`}
            >
              <h2 className="text-2xl font-bold">Risk Trigger</h2>
              <p className="mt-2 text-lg">
                Overall Risk: <strong>{summary.overallRisk}</strong>
              </p>
              {/* Plain-language explainability for risk */}
              {summary.riskExplanation && (
                <div className="mt-3 p-3 rounded-lg bg-[var(--accent-100)]/60 text-[var(--accent-700)] text-sm">
                  <strong>Why this risk?</strong> {summary.riskExplanation}
                </div>
              )}
              <p className="mt-1 text-sm">
                Total Days Analyzed: <strong>{summary.totalDaysAnalyzed}</strong>
              </p>
              <p className="mt-3 text-sm">{summary.futureImpact}</p>
              <p className="mt-1 text-sm">{summary.cognitiveOverload}</p>
              <p className="mt-1 text-sm">{summary.dopamineWarning}</p>
              <p className="mt-3 text-sm font-semibold">AI Suggestion: {summary.aiSuggestion}</p>
            </section>
            {/* Metric cards for risk, focus, recovery */}
            <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="glass rounded-2xl p-5 flex flex-col items-center">
                <span className="text-3xl font-bold text-[var(--risk-400)]">{summary.overallRisk || '-'}</span>
                <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--risk-400)]">Risk</span>
              </div>
              <div className="glass rounded-2xl p-5 flex flex-col items-center">
                <span className="text-3xl font-bold text-[var(--accent-500)]">{summary.focusScore ?? '-'}</span>
                <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-500)]">Focus</span>
              </div>
              <div className="glass rounded-2xl p-5 flex flex-col items-center">
                <span className="text-3xl font-bold text-[var(--success-500)]">{summary.recoveryScore ?? '-'}</span>
                <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--success-500)]">Recovery</span>
              </div>
            </section>

            {trends.available && (
              <section className="glass mb-8 rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">Trends (first vs second half of period)</h3>
                <div className="mb-4 grid gap-3 sm:grid-cols-3 text-sm">
                  <div className="theme-card-elevated theme-border rounded-lg border p-3">
                    <p className="theme-text-muted">Short video</p>
                    <p className="theme-text mt-1">{trends.shortVideoHours?.first ?? "-"} → {trends.shortVideoHours?.second ?? "-"} hrs</p>
                    <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs ${trends.shortVideoHours?.trend === "down" ? "theme-trend-down" : trends.shortVideoHours?.trend === "up" ? "theme-trend-up" : "theme-trend-stable"}`}>
                      {trends.shortVideoHours?.trend ?? "—"}
                    </span>
                  </div>
                  <div className="theme-card-elevated theme-border rounded-lg border p-3">
                    <p className="theme-text-muted">Night usage</p>
                    <p className="theme-text mt-1">{trends.nightUsageMinutes?.first ?? "-"} → {trends.nightUsageMinutes?.second ?? "-"} min</p>
                    <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs ${trends.nightUsageMinutes?.trend === "down" ? "theme-trend-down" : trends.nightUsageMinutes?.trend === "up" ? "theme-trend-up" : "theme-trend-stable"}`}>
                      {trends.nightUsageMinutes?.trend ?? "—"}
                    </span>
                  </div>
                  <div className="theme-card-elevated theme-border rounded-lg border p-3">
                    <p className="theme-text-muted">Unlocks</p>
                    <p className="theme-text mt-1">{trends.unlockCount?.first ?? "-"} → {trends.unlockCount?.second ?? "-"}</p>
                    <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs ${trends.unlockCount?.trend === "down" ? "theme-trend-down" : trends.unlockCount?.trend === "up" ? "theme-trend-up" : "theme-trend-stable"}`}>
                      {trends.unlockCount?.trend ?? "—"}
                    </span>
                  </div>
                </div>
                {trendsChartData && <Line data={trendsChartData} options={chartThemeOptions} />}
              </section>
            )}

            {(streaks.achievements?.length > 0 || streaks.maxLowRiskStreak != null) && (
              <section className="glass mb-8 rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">Streaks & Achievements</h3>
                <div className="flex flex-wrap gap-3 text-sm">
                  {streaks.currentLowRiskStreak != null && (
                    <span className="rounded-full border border-[var(--accent-500)]/50 bg-[var(--accent-500)]/10 px-4 py-2 theme-accent">
                      Current low-risk streak: {streaks.currentLowRiskStreak} days
                    </span>
                  )}
                  {streaks.maxLowRiskStreak != null && streaks.maxLowRiskStreak > 0 && (
                    <span className="theme-card-elevated theme-border rounded-full border px-4 py-2 theme-text-secondary">
                      Best streak: {streaks.maxLowRiskStreak} days
                    </span>
                  )}
                  {streaks.achievements?.map((a) => (
                    <span key={a.id} className="rounded-full border border-[var(--warn-500)]/40 bg-[var(--warn-500)]/10 px-4 py-2 text-[var(--warn-400)]" title={a.label}>
                      {a.icon} {a.label}
                    </span>
                  ))}
                </div>
                {streaks.bestDay && (
                  <p className="theme-text-muted mt-3 text-xs">Best day: {streaks.bestDay.date} (Risk: {streaks.bestDay.risk})</p>
                )}
              </section>
            )}

            {recoveryPlan.length > 0 && (
              <section className="glass mb-8 rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">Recovery plan — actionable steps</h3>
                <ul className="space-y-2 text-sm">
                  {recoveryPlan.map((action) => (
                    <li key={action.id} className="theme-card-elevated theme-border flex items-start gap-3 rounded-lg border p-3">
                      <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${action.priority === "high" ? "bg-[var(--risk-500)]/20 text-[var(--risk-400)]" : action.priority === "medium" ? "bg-[var(--warn-500)]/20 text-[var(--warn-400)]" : "theme-trend-stable"}`}>
                        {action.priority}
                      </span>
                      <span className="theme-text-secondary">{action.title}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="glass rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">Risk Distribution (Bar Chart)</h3>
                {barChartData ? <Bar data={barChartData} options={chartThemeOptions} /> : null}
              </div>
              <div className="glass rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">Night vs Day Usage (Pie Chart)</h3>
                {pieChartData ? <Pie data={pieChartData} options={chartThemeOptions} /> : null}
              </div>
              <div className="glass rounded-2xl p-6 fade-up">
                <h3 className="theme-text mb-4 text-lg font-semibold">10-30 Year Projection</h3>
                {timelineChartData ? <Line data={timelineChartData} options={chartThemeOptions} /> : null}
              </div>
            </section>

            <section className="glass rounded-2xl p-6 fade-up">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="theme-text text-lg font-semibold">Explainability & Health Metrics</h3>
                <div className="flex items-center gap-2">
                  <span className="theme-border rounded-full border px-3 py-1 text-xs theme-text-muted">
                    Confidence: {summary.confidenceScore ?? 0}%
                  </span>
                  <button type="button" onClick={() => handleExport("json")} className="theme-btn-secondary rounded-lg px-3 py-1.5 text-xs">Export JSON</button>
                  <button type="button" onClick={() => handleExport("csv")} className="theme-btn-secondary rounded-lg px-3 py-1.5 text-xs">Export CSV</button>
                </div>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="theme-card-elevated theme-border rounded-2xl border p-4">
                  <p className="text-xs uppercase tracking-[0.2em] theme-text-muted">Behavior Signals</p>
                  <p className="theme-text mt-3 text-sm">Fragmentation Score: {summary.fragmentationScoreAvg ?? 0}</p>
                  <p className="theme-text mt-2 text-sm">Dopamine Loop Intensity: {summary.dopamineLoopIntensityAvg ?? 0}</p>
                  <p className="theme-text mt-2 text-sm">Sleep Debt Level: {summary.sleepDebtLevel ?? "-"}</p>
                  <p className="theme-text mt-2 text-sm">Habit Momentum: {summary.habitMomentumState ?? "-"}</p>
                </div>
                <div className="theme-card-elevated theme-border rounded-2xl border p-4">
                  <p className="text-xs uppercase tracking-[0.2em] theme-text-muted">Why This Risk?</p>
                  <p className="theme-text-secondary mt-3 text-sm">
                    {summary.riskExplanation ?? "Risk explanation will appear here after analysis."}
                  </p>
                  <p className="mt-3 text-xs theme-text-muted">Recovery Simulation</p>
                  <p className="theme-text mt-2 text-sm">
                    {summary.recoverySimulation?.message ?? ""}
                  </p>
                </div>
              </div>
            </section>

            <section className="glass rounded-2xl p-6 fade-up">
              <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
                <button
                  type="button"
                  onClick={() => setActiveTab("overview")}
                  className={`rounded-full border px-4 py-1.5 ${activeTab === "overview" ? "border-[var(--accent-400)] bg-[var(--accent-500)]/10 theme-accent" : "theme-border theme-text-muted"}`}
                >
                  Daily Overview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("details")}
                  className={`rounded-full border px-4 py-1.5 ${activeTab === "details" ? "border-[var(--accent-400)] bg-[var(--accent-500)]/10 theme-accent" : "theme-border theme-text-muted"}`}
                >
                  Detailed Table
                </button>
              </div>

              {activeTab === "overview" ? (
                <div className="grid gap-4 md:grid-cols-3">
                  {days.map((day) => (
                    <div key={day.date} className="theme-card-elevated theme-border rounded-2xl border p-4">
                      <p className="text-xs uppercase tracking-[0.2em] theme-text-muted">{day.date}</p>
                      <p className="theme-text mt-3 text-sm">Short Video: {day.shortVideoHours} hrs</p>
                      <p className="theme-text mt-2 text-sm">Night Usage: {day.nightUsageMinutes} min</p>
                      <p className="theme-text mt-2 text-sm">Unlocks: {day.unlockCount}</p>
                      <p className="mt-3 text-xs theme-text-muted">Risk</p>
                      <span className={`mt-1 inline-flex ${riskBadgeStyle(day.risk)}`}>
                        {day.risk}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr className="theme-border theme-text-muted border-b text-left">
                        <th className="px-3 py-3">Date</th>
                        <th className="px-3 py-3">ShortVideo Hrs</th>
                        <th className="px-3 py-3">Night Usage</th>
                        <th className="px-3 py-3">Unlocks</th>
                        <th className="px-3 py-3">Risk</th>
                        <th className="px-3 py-3">Future Impact</th>
                        <th className="px-3 py-3">AI Suggestion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {days.map((row, index) => (
                        <tr key={index} className="theme-border border-b">
                          <td className="theme-text px-3 py-3">{row.date}</td>
                          <td className="theme-text px-3 py-3">{row.shortVideoHours}</td>
                          <td className="theme-text px-3 py-3">
                            {row.nightUsageMinutes} min ({row.nightUsageLevel})
                          </td>
                          <td className="theme-text px-3 py-3">{row.unlockCount}</td>
                          <td className="px-3 py-3">
                            <span className={riskBadgeStyle(row.risk)}>{row.risk}</span>
                          </td>
                          <td className="theme-text-secondary px-3 py-3">{row.futureImpact}</td>
                          <td className="theme-text-secondary px-3 py-3">{row.aiSuggestion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
        </>
        )}
      </div>
      <nav className="nav-bar fixed bottom-4 left-1/2 z-50 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between rounded-full px-6 py-3 text-xs shadow-2xl backdrop-blur md:hidden">
        <button type="button" onClick={() => setScreen("overview")} className={screen === "overview" ? "active" : ""}>Overview</button>
        <button type="button" onClick={() => setScreen("explain")} className={screen === "explain" ? "active" : ""}>Explain</button>
        <button type="button" onClick={() => setScreen("settings")} className={screen === "settings" ? "active" : ""}>Settings</button>
      </nav>
    </div>
  );
}
