import React from "react";
import { BrainIcon, SparklesIcon, SettingsIcon, RotateCcwIcon, ClockIcon } from "./Icons.jsx";

export default function Navbar({
  currentStage,
  onReset,
  onOpenSettings,
  onOpenHistory,
  historyCount = 0,
  hasApiKey,
  backendHasKey,
  activeModel
}) {
  const isKeyPresent = Boolean(hasApiKey || backendHasKey);
  const statusLabel = isKeyPresent
    ? (backendHasKey ? "Gemini Ready (.env)" : "Gemini Ready (Live)")
    : "Set Gemini Key";

  return (
    <header className="navbar glass-card" style={{ marginBottom: "2rem", padding: "1rem 1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer" }} onClick={onReset}>
          <div style={{
            background: "linear-gradient(135deg, #6366f1, #3b82f6)",
            color: "#ffffff",
            width: "42px",
            height: "42px",
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(99, 102, 241, 0.4)"
          }}>
            <BrainIcon size={24} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "1.25rem", fontWeight: "800", letterSpacing: "-0.02em" }}>
                AI InterviewMate
              </span>
              <span className="badge badge-indigo" style={{ fontSize: "0.65rem", padding: "0.15rem 0.45rem" }}>
                100% AI
              </span>
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Intelligent Mock Interview Powered by Google Gemini
            </div>
          </div>
        </div>

        {/* Stage Breadcrumb Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div className={`badge ${currentStage === "select" ? "badge-indigo" : "badge-emerald"}`} style={{ opacity: currentStage === "select" ? 1 : 0.65 }}>
            1. Role
          </div>
          <span style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>&rarr;</span>
          <div className={`badge ${currentStage === "interview" ? "badge-indigo" : currentStage === "report" ? "badge-emerald" : ""}`} style={{
            background: currentStage === "interview" ? "rgba(99, 102, 241, 0.2)" : "rgba(255, 255, 255, 0.05)",
            color: currentStage === "interview" ? "#818cf8" : currentStage === "report" ? "#34d399" : "var(--text-dim)",
            border: "1px solid rgba(255, 255, 255, 0.1)"
          }}>
            2. Interview
          </div>
          <span style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>&rarr;</span>
          <div className={`badge ${currentStage === "report" ? "badge-indigo" : ""}`} style={{
            background: currentStage === "report" ? "rgba(99, 102, 241, 0.2)" : "rgba(255, 255, 255, 0.05)",
            color: currentStage === "report" ? "#818cf8" : "var(--text-dim)",
            border: "1px solid rgba(255, 255, 255, 0.1)"
          }}>
            3. Report
          </div>
        </div>

        {/* Right Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {onOpenHistory && (
            <button
              className="btn btn-secondary"
              onClick={onOpenHistory}
              title="View past interview sessions and performance reports"
              style={{
                padding: "0.5rem 0.85rem",
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "0.45rem"
              }}
            >
              <ClockIcon size={15} />
              <span>History</span>
              {historyCount > 0 && (
                <span
                  style={{
                    background: "var(--accent-indigo)",
                    color: "#ffffff",
                    fontSize: "0.7rem",
                    fontWeight: "700",
                    borderRadius: "999px",
                    padding: "0.1rem 0.45rem",
                    lineHeight: 1.2
                  }}
                >
                  {historyCount}
                </span>
              )}
            </button>
          )}

          {currentStage !== "select" && (
            <button className="btn btn-secondary" onClick={onReset} title="Start New Session" style={{ padding: "0.5rem 0.85rem", fontSize: "0.85rem" }}>
              <RotateCcwIcon size={15} />
              <span>New Session</span>
            </button>
          )}

          <button
            className={`btn ${isKeyPresent ? "btn-outline" : "btn-secondary"}`}
            onClick={onOpenSettings}
            title={isKeyPresent ? `Active: ${activeModel || "gemini-3.5-flash-lite"}` : "Configure Gemini API Key"}
            style={{
              padding: "0.5rem 0.85rem",
              fontSize: "0.85rem",
              border: isKeyPresent ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid rgba(244, 63, 94, 0.4)"
            }}
          >
            <SettingsIcon size={16} />
            <span style={{ color: isKeyPresent ? "#34d399" : "#fb7185", fontWeight: "600", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: isKeyPresent ? "#10b981" : "#f43f5e"
              }} />
              {statusLabel}
            </span>
          </button>
        </div>

      </div>
    </header>
  );
}

