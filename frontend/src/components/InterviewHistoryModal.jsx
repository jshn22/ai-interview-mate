import React, { useEffect, useState, useMemo } from "react";
import {
  ClockIcon,
  XIcon,
  AwardIcon,
  SparklesIcon,
  TrashIcon,
  ArrowRightIcon,
  BarChart3Icon,
  TrendingUpIcon,
  CheckCircleIcon
} from "./Icons.jsx";

export default function InterviewHistoryModal({
  isOpen,
  onClose,
  history = [],
  onOpenReport,
  onDeleteItem,
  onClearHistory
}) {
  const [activeTab, setActiveTab] = useState("sessions"); // 'sessions' | 'analytics'
  const [confirmClear, setConfirmClear] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Chronologically sorted sessions (oldest to newest for trend analysis)
  const chronologicalHistory = useMemo(() => {
    return [...history].sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [history]);

  // Calculated Statistics 100% from actual saved data
  const stats = useMemo(() => {
    if (history.length === 0) {
      return {
        totalSessions: 0,
        avgScore: 0,
        maxScore: 0,
        minScore: 0,
        delta: 0,
        isPositiveDelta: true,
        totalQuestions: 0,
        dimensions: { "Technical Accuracy": 0, "Clarity": 0, "Completeness": 0, "Structure": 0 },
        roleBreakdown: {}
      };
    }

    const scores = chronologicalHistory.map((item) => {
      const val = parseFloat(item.report?.overallScore);
      return isNaN(val) ? 0 : val;
    });

    const totalSessions = history.length;
    const totalScoreSum = scores.reduce((acc, s) => acc + s, 0);
    const avgScore = (totalScoreSum / totalSessions).toFixed(1);
    const maxScore = Math.max(...scores).toFixed(1);
    const minScore = Math.min(...scores).toFixed(1);

    // Improvement trajectory: difference between first interview and latest interview
    let delta = 0;
    let isPositiveDelta = true;
    if (scores.length >= 2) {
      const firstScore = scores[0];
      const latestScore = scores[scores.length - 1];
      const diff = latestScore - firstScore;
      delta = Math.abs(diff).toFixed(1);
      isPositiveDelta = diff >= 0;
    }

    // Total questions answered across all sessions
    const totalQuestions = history.reduce((acc, item) => {
      const qCount = item.sessionHistory?.length || item.totalQuestions || item.questions?.length || 0;
      return acc + qCount;
    }, 0);

    // 4-Pillar Dimensional Averages
    const dimsSum = {
      "Technical Accuracy": 0,
      "Clarity": 0,
      "Completeness": 0,
      "Structure": 0
    };
    let dimsCount = 0;

    history.forEach((item) => {
      const dims = item.report?.dimensionalAverages;
      if (dims) {
        dimsSum["Technical Accuracy"] += parseFloat(dims.technicalAccuracy) || 0;
        dimsSum["Clarity"] += parseFloat(dims.clarity) || 0;
        dimsSum["Completeness"] += parseFloat(dims.completeness) || 0;
        dimsSum["Structure"] += parseFloat(dims.structure) || 0;
        dimsCount++;
      }
    });

    const dimensions = {
      "Technical Accuracy": dimsCount > 0 ? (dimsSum["Technical Accuracy"] / dimsCount).toFixed(1) : 0,
      "Clarity": dimsCount > 0 ? (dimsSum["Clarity"] / dimsCount).toFixed(1) : 0,
      "Completeness": dimsCount > 0 ? (dimsSum["Completeness"] / dimsCount).toFixed(1) : 0,
      "Structure": dimsCount > 0 ? (dimsSum["Structure"] / dimsCount).toFixed(1) : 0
    };

    // Role-by-Role breakdown
    const roleMap = {};
    history.forEach((item) => {
      const r = item.role || "General";
      const s = parseFloat(item.report?.overallScore) || 0;
      if (!roleMap[r]) {
        roleMap[r] = { count: 0, totalScore: 0 };
      }
      roleMap[r].count += 1;
      roleMap[r].totalScore += s;
    });

    const roleBreakdown = {};
    Object.keys(roleMap).forEach((r) => {
      roleBreakdown[r] = {
        count: roleMap[r].count,
        avg: (roleMap[r].totalScore / roleMap[r].count).toFixed(1)
      };
    });

    return {
      totalSessions,
      avgScore,
      maxScore,
      minScore,
      delta,
      isPositiveDelta,
      totalQuestions,
      dimensions,
      roleBreakdown
    };
  }, [history, chronologicalHistory]);

  if (!isOpen) return null;

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_) {
      return dateStr;
    }
  };

  const getBadgeColor = (color) => {
    switch (color) {
      case "emerald":
        return { bg: "rgba(16, 185, 129, 0.15)", border: "rgba(16, 185, 129, 0.35)", text: "#34d399" };
      case "amber":
        return { bg: "rgba(245, 158, 11, 0.15)", border: "rgba(245, 158, 11, 0.35)", text: "#fbbf24" };
      case "rose":
        return { bg: "rgba(244, 63, 94, 0.15)", border: "rgba(244, 63, 94, 0.35)", text: "#fb7185" };
      case "blue":
      default:
        return { bg: "rgba(59, 130, 246, 0.15)", border: "rgba(59, 130, 246, 0.35)", text: "#60a5fa" };
    }
  };

  // SVG Chart Dimensions & Coordinates
  const chartWidth = 640;
  const chartHeight = 170;
  const paddingLeft = 45;
  const paddingRight = 45;
  const paddingTop = 28;
  const paddingBottom = 35;

  const chartPoints = chronologicalHistory.map((item, idx) => {
    const score = Math.max(0, Math.min(10, parseFloat(item.report?.overallScore) || 0));
    const total = chronologicalHistory.length;
    const x = total === 1
      ? chartWidth / 2
      : paddingLeft + (idx / (total - 1)) * (chartWidth - paddingLeft - paddingRight);
    const usableHeight = chartHeight - paddingTop - paddingBottom;
    const y = chartHeight - paddingBottom - (score / 10) * usableHeight;
    return { x, y, score, item, idx };
  });

  const polylinePoints = chartPoints.map((p) => `${p.x},${p.y}`).join(" ");

  // Closed polygon for area gradient below line
  const areaPolygonPoints = chartPoints.length > 0
    ? `${chartPoints[0].x},${chartHeight - paddingBottom} ${polylinePoints} ${chartPoints[chartPoints.length - 1].x},${chartHeight - paddingBottom}`
    : "";

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0, 0, 0, 0.78)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9998,
        padding: "1rem"
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="glass-card fade-in"
        style={{
          width: "100%",
          maxWidth: "840px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          padding: "1.75rem",
          position: "relative",
          boxShadow: "0 25px 50px rgba(0, 0, 0, 0.7), 0 0 30px rgba(99, 102, 241, 0.15)"
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "1.25rem",
            right: "1.25rem",
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            cursor: "pointer",
            padding: "0.25rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
          title="Close History"
        >
          <XIcon size={20} />
        </button>

        {/* Modal Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", paddingRight: "2rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #6366f1, #3b82f6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 4px 12px rgba(99, 102, 241, 0.35)"
              }}
            >
              <ClockIcon size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700" }}>
                  Interview Performance & History
                </h3>
                <span className="badge badge-indigo" style={{ fontSize: "0.7rem", padding: "0.15rem 0.5rem" }}>
                  {history.length} Sessions
                </span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                Track score trajectories, aggregate rubric competencies, and review Gemini reports
              </div>
            </div>
          </div>

          {history.length > 0 && activeTab === "sessions" && (
            <div>
              {confirmClear ? (
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "#fda4af" }}>Delete all records?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    style={{
                      background: "rgba(244, 63, 94, 0.2)",
                      border: "1px solid rgba(244, 63, 94, 0.4)",
                      color: "#fb7185",
                      borderRadius: "0.35rem",
                      padding: "0.25rem 0.6rem",
                      fontSize: "0.75rem",
                      cursor: "pointer"
                    }}
                  >
                    Yes, Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-muted)",
                      borderRadius: "0.35rem",
                      padding: "0.25rem 0.6rem",
                      fontSize: "0.75rem",
                      cursor: "pointer"
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    textDecoration: "underline"
                  }}
                  title="Clear all saved interview records"
                >
                  Clear All History
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sub-Navigation Tabs */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", paddingBottom: "0.5rem" }}>
          <button
            type="button"
            onClick={() => setActiveTab("sessions")}
            className={`btn ${activeTab === "sessions" ? "btn-primary" : "btn-secondary"}`}
            style={{
              padding: "0.4rem 0.95rem",
              fontSize: "0.825rem",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              borderRadius: "0.5rem"
            }}
          >
            <ClockIcon size={14} />
            <span>Past Sessions ({history.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`btn ${activeTab === "analytics" ? "btn-primary" : "btn-secondary"}`}
            style={{
              padding: "0.4rem 0.95rem",
              fontSize: "0.825rem",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              borderRadius: "0.5rem"
            }}
          >
            <BarChart3Icon size={14} />
            <span>Performance Analytics</span>
            {history.length >= 2 && (
              <span
                style={{
                  background: stats.isPositiveDelta ? "rgba(16, 185, 129, 0.25)" : "rgba(245, 158, 11, 0.25)",
                  color: stats.isPositiveDelta ? "#34d399" : "#fbbf24",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  padding: "0.1rem 0.35rem",
                  borderRadius: "0.3rem"
                }}
              >
                {stats.isPositiveDelta ? `+${stats.delta}` : `-${stats.delta}`} pts
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div style={{ flex: 1, overflowY: "auto", paddingRight: "0.35rem" }}>
          
          {/* TAB 1: SESSIONS LIST */}
          {activeTab === "sessions" && (
            <>
              {history.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "3.5rem 1.5rem",
                    background: "rgba(255, 255, 255, 0.02)",
                    borderRadius: "1rem",
                    border: "1px dashed var(--border-subtle)"
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      background: "rgba(99, 102, 241, 0.1)",
                      border: "1px solid rgba(99, 102, 241, 0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 1.25rem auto",
                      color: "#818cf8"
                    }}
                  >
                    <ClockIcon size={28} />
                  </div>
                  <h4 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>
                    No Completed Interviews Yet
                  </h4>
                  <p style={{ fontSize: "0.875rem", color: "var(--text-dim)", maxWidth: "420px", margin: "0 auto 1.5rem auto", lineHeight: 1.5 }}>
                    When you finish an interview, your complete Gemini AI assessment, scoring breakdown, and personalized recommendations will automatically appear here.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                    style={{ fontSize: "0.85rem", padding: "0.55rem 1.25rem" }}
                  >
                    Start an Interview
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {history.map((item) => {
                    const report = item.report || {};
                    const score = report.overallScore ?? "—";
                    const badge = report.performanceBadge || "Evaluated";
                    const badgeColor = getBadgeColor(report.badgeColor);
                    const summary = report.summaryAssessment || "Comprehensive assessment completed.";

                    return (
                      <div
                        key={item.id}
                        className="glass-card"
                        style={{
                          padding: "1.25rem 1.5rem",
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                          transition: "all 0.2s ease"
                        }}
                      >
                        {/* Top Row: Role, Difficulty, Date, Delete */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            <span style={{ fontWeight: "700", fontSize: "1.05rem", color: "#fff" }}>
                              {item.role}
                            </span>
                            <span
                              className={`badge ${item.difficulty === "Easy" ? "badge-emerald" : item.difficulty === "Hard" ? "badge-rose" : "badge-blue"}`}
                              style={{ fontSize: "0.72rem" }}
                            >
                              {item.difficulty}
                            </span>
                            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              ({item.totalQuestions || item.questions?.length || 3} questions)
                            </span>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                              {formatDate(item.date)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              style={{
                                background: "none",
                                border: "none",
                                color: "var(--text-muted)",
                                cursor: "pointer",
                                padding: "0.2rem",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                              }}
                              title="Delete this record"
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Middle Row: Score Pill + Summary Assessment */}
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem", marginBottom: "1rem" }}>
                          <div
                            style={{
                              background: badgeColor.bg,
                              border: `1px solid ${badgeColor.border}`,
                              borderRadius: "0.75rem",
                              padding: "0.65rem 0.95rem",
                              textAlign: "center",
                              minWidth: "90px",
                              flexShrink: 0
                            }}
                          >
                            <div style={{ fontSize: "1.3rem", fontWeight: "800", color: badgeColor.text, lineHeight: 1.1 }}>
                              {score}
                              <span style={{ fontSize: "0.75rem", fontWeight: "500", color: "var(--text-muted)" }}>/10</span>
                            </div>
                            <div style={{ fontSize: "0.68rem", color: badgeColor.text, fontWeight: "600", marginTop: "0.2rem" }}>
                              {badge}
                            </div>
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", color: "#818cf8", marginBottom: "0.25rem", fontWeight: "600" }}>
                              <SparklesIcon size={13} />
                              <span>Gemini Assessment</span>
                            </div>
                            <p
                              style={{
                                fontSize: "0.85rem",
                                color: "var(--text-dim)",
                                margin: 0,
                                lineHeight: 1.45,
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden"
                              }}
                            >
                              {summary}
                            </p>
                          </div>
                        </div>

                        {/* Bottom Action Row */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(255, 255, 255, 0.05)", paddingTop: "0.75rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            {report.strongestTechnicalAreas && report.strongestTechnicalAreas.length > 0 && (
                              <span>
                                Top Strength: <strong style={{ color: "#34d399" }}>{report.strongestTechnicalAreas[0]}</strong>
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => onOpenReport(item)}
                            style={{
                              padding: "0.4rem 0.85rem",
                              fontSize: "0.825rem",
                              borderColor: "rgba(99, 102, 241, 0.4)",
                              color: "#c7d2fe",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.4rem"
                            }}
                          >
                            <span>Inspect Full Report</span>
                            <ArrowRightIcon size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: PERFORMANCE ANALYTICS */}
          {activeTab === "analytics" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {history.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "3.5rem 1.5rem",
                    background: "rgba(255, 255, 255, 0.02)",
                    borderRadius: "1rem",
                    border: "1px dashed var(--border-subtle)"
                  }}
                >
                  <BarChart3Icon size={32} style={{ color: "#818cf8", margin: "0 auto 1rem auto" }} />
                  <h4 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>No Analytics Available</h4>
                  <p style={{ fontSize: "0.875rem", color: "var(--text-dim)", maxWidth: "420px", margin: "0 auto" }}>
                    Complete mock interviews to track your score progression, accuracy trends, and skill benchmarks.
                  </p>
                </div>
              ) : (
                <>
                  {/* Key Metrics Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.85rem" }}>
                    
                    {/* Overall Average */}
                    <div className="glass-card" style={{ padding: "1rem 1.15rem", borderTop: "3px solid var(--accent-indigo)" }}>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Overall Average Score
                      </div>
                      <div style={{ fontSize: "1.65rem", fontWeight: "800", color: "#818cf8" }}>
                        {stats.avgScore}
                        <span style={{ fontSize: "0.85rem", fontWeight: "500", color: "var(--text-muted)" }}>/10</span>
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: "0.25rem" }}>
                        Across {stats.totalSessions} completed session{stats.totalSessions > 1 ? "s" : ""}
                      </div>
                    </div>

                    {/* Improvement Delta */}
                    <div className="glass-card" style={{ padding: "1rem 1.15rem", borderTop: stats.isPositiveDelta ? "3px solid #10b981" : "3px solid #f59e0b" }}>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Score Progression Trend
                      </div>
                      <div style={{ display: "flex", alignItems: "baseline", gap: "0.35rem" }}>
                        <span style={{ fontSize: "1.65rem", fontWeight: "800", color: stats.isPositiveDelta ? "#34d399" : "#fbbf24" }}>
                          {history.length >= 2 ? (stats.isPositiveDelta ? `+${stats.delta}` : `-${stats.delta}`) : "Baseline"}
                        </span>
                        {history.length >= 2 && (
                          <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>pts</span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: "0.25rem" }}>
                        {history.length >= 2
                          ? `${stats.isPositiveDelta ? "Improvement" : "Variance"} from first interview`
                          : "First session baseline established"}
                      </div>
                    </div>

                    {/* Peak & Lowest Score */}
                    <div className="glass-card" style={{ padding: "1rem 1.15rem", borderTop: "3px solid #3b82f6" }}>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Score Range
                      </div>
                      <div style={{ fontSize: "1.65rem", fontWeight: "800", color: "#60a5fa" }}>
                        {stats.maxScore}
                        <span style={{ fontSize: "0.8rem", fontWeight: "500", color: "var(--text-muted)", marginLeft: "0.4rem" }}>
                          (Low: {stats.minScore})
                        </span>
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: "0.25rem" }}>
                        Highest score achieved
                      </div>
                    </div>

                    {/* Total Evaluated Questions */}
                    <div className="glass-card" style={{ padding: "1rem 1.15rem", borderTop: "3px solid #ec4899" }}>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
                        Questions Evaluated
                      </div>
                      <div style={{ fontSize: "1.65rem", fontWeight: "800", color: "#f472b6" }}>
                        {stats.totalQuestions}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-dim)", marginTop: "0.25rem" }}>
                        100% analyzed by Gemini
                      </div>
                    </div>
                  </div>

                  {/* Score Trajectory Trend Chart */}
                  <div className="glass-card" style={{ padding: "1.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <TrendingUpIcon size={18} style={{ color: "#818cf8" }} />
                        <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>
                          Score Progression Across Interviews
                        </span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        {chronologicalHistory.length === 1
                          ? "1 baseline session recorded (complete more to extend curve)"
                          : `${chronologicalHistory.length} sessions plotted chronologically`}
                      </div>
                    </div>

                    {/* SVG Trendline Graphic */}
                    <div style={{ width: "100%", overflowX: "auto" }}>
                      <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        style={{ width: "100%", height: "auto", minWidth: "480px", display: "block" }}
                      >
                        <defs>
                          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Horizontal Gridlines */}
                        {[10, 7.5, 5, 2.5, 0].map((gridVal) => {
                          const usable = chartHeight - paddingTop - paddingBottom;
                          const gridY = chartHeight - paddingBottom - (gridVal / 10) * usable;
                          return (
                            <g key={gridVal}>
                              <line
                                x1={paddingLeft}
                                y1={gridY}
                                x2={chartWidth - paddingRight}
                                y2={gridY}
                                stroke="rgba(255, 255, 255, 0.08)"
                                strokeDasharray={gridVal === 0 ? "none" : "3,3"}
                              />
                              <text
                                x={paddingLeft - 8}
                                y={gridY + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="var(--text-dim)"
                              >
                                {gridVal}
                              </text>
                            </g>
                          );
                        })}

                        {/* Area Fill */}
                        {chartPoints.length > 1 && (
                          <polygon points={areaPolygonPoints} fill="url(#scoreAreaGrad)" />
                        )}

                        {/* Connecting Line */}
                        {chartPoints.length > 1 && (
                          <polyline
                            points={polylinePoints}
                            fill="none"
                            stroke="#6366f1"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}

                        {/* Data Points */}
                        {chartPoints.map((pt, idx) => {
                          const isHovered = hoveredPoint === idx;
                          return (
                            <g
                              key={idx}
                              style={{ cursor: "pointer" }}
                              onMouseEnter={() => setHoveredPoint(idx)}
                              onMouseLeave={() => setHoveredPoint(null)}
                              onClick={() => onOpenReport(pt.item)}
                            >
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isHovered ? 7 : 5}
                                fill="#ffffff"
                                stroke="#6366f1"
                                strokeWidth="3"
                                style={{ transition: "r 0.15s ease" }}
                              />

                              {/* Score Tag Above Point */}
                              <text
                                x={pt.x}
                                y={pt.y - 10}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="700"
                                fill={pt.score >= 8 ? "#34d399" : pt.score >= 6 ? "#818cf8" : "#fbbf24"}
                              >
                                {pt.score}
                              </text>

                              {/* X Axis Session Label */}
                              <text
                                x={pt.x}
                                y={chartHeight - 12}
                                textAnchor="middle"
                                fontSize="10"
                                fill="var(--text-dim)"
                              >
                                S{idx + 1}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Hovered Point Info Pill */}
                    {hoveredPoint !== null && chartPoints[hoveredPoint] && (
                      <div
                        style={{
                          marginTop: "0.75rem",
                          padding: "0.5rem 0.85rem",
                          background: "rgba(99, 102, 241, 0.12)",
                          border: "1px solid rgba(99, 102, 241, 0.3)",
                          borderRadius: "0.5rem",
                          fontSize: "0.8rem",
                          color: "#c7d2fe",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          animation: "fadeIn 0.2s ease"
                        }}
                      >
                        <div>
                          <strong>Session {hoveredPoint + 1}:</strong> {chartPoints[hoveredPoint].item.role} ({chartPoints[hoveredPoint].item.difficulty}) &bull; Score: <strong>{chartPoints[hoveredPoint].score}/10</strong> &bull; {formatDate(chartPoints[hoveredPoint].item.date)}
                        </div>
                        <span style={{ fontSize: "0.75rem", textDecoration: "underline", cursor: "pointer" }}>
                          Click point to inspect report &rarr;
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Two Column Breakdown: Competency Pillars & Roles */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
                    
                    {/* 4 Pillars Aggregate */}
                    <div className="glass-card" style={{ padding: "1.25rem 1.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "1rem" }}>
                        <AwardIcon size={17} style={{ color: "#34d399" }} />
                        <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>
                          Historical Rubric Competency
                        </span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                        {Object.entries(stats.dimensions).map(([dimName, score]) => {
                          const numScore = parseFloat(score) || 0;
                          const pct = Math.min(100, (numScore / 10) * 100);
                          return (
                            <div key={dimName}>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.25rem" }}>
                                <span style={{ color: "var(--text-main)" }}>{dimName}</span>
                                <span style={{ fontWeight: "700", color: "#818cf8" }}>{score}/10</span>
                              </div>
                              <div style={{ height: "6px", background: "rgba(255, 255, 255, 0.08)", borderRadius: "3px", overflow: "hidden" }}>
                                <div
                                  style={{
                                    height: "100%",
                                    width: `${pct}%`,
                                    background: numScore >= 8 ? "#10b981" : numScore >= 6.5 ? "linear-gradient(90deg, #6366f1, #3b82f6)" : "#f59e0b",
                                    borderRadius: "3px",
                                    transition: "width 0.4s ease"
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Role-by-Role Performance */}
                    <div className="glass-card" style={{ padding: "1.25rem 1.5rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "1rem" }}>
                        <SparklesIcon size={17} style={{ color: "#818cf8" }} />
                        <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>
                          Performance by Job Role
                        </span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        {Object.entries(stats.roleBreakdown).map(([roleName, data]) => {
                          return (
                            <div
                              key={roleName}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "0.55rem 0.85rem",
                                background: "rgba(255, 255, 255, 0.03)",
                                borderRadius: "0.5rem",
                                border: "1px solid rgba(255, 255, 255, 0.06)"
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: "600", fontSize: "0.875rem", color: "#fff" }}>
                                  {roleName}
                                </div>
                                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                                  {data.count} session{data.count > 1 ? "s" : ""} completed
                                </div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: "1.1rem", fontWeight: "800", color: "#818cf8" }}>
                                  {data.avg}
                                  <span style={{ fontSize: "0.75rem", fontWeight: "500", color: "var(--text-muted)" }}>/10</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
