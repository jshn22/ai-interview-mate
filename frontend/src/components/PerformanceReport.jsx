import React, { useState } from "react";
import { AwardIcon, CheckCircleIcon, AlertTriangleIcon, SparklesIcon, DownloadIcon, RotateCcwIcon, BookOpenIcon, ClockIcon } from "./Icons.jsx";

export default function PerformanceReport({ report, session, onRetake, onSelectRole, onViewHistory }) {
  const [activeTab, setActiveTab] = useState(0);

  if (!report) return null;

  const {
    overallScore = 0,
    performanceBadge = "Evaluated",
    badgeColor = "blue",
    summaryAssessment = "",
    dimensionalAverages = { technicalAccuracy: 0, clarity: 0, completeness: 0, structure: 0 },
    strongestTechnicalAreas = [],
    weakTechnicalAreas = [],
    conceptsNeedingRevision = [],
    personalizedRecommendations = [],
    suggestedTopicsForPreparation = []
  } = report;

  const sessionHistory = session.sessionHistory || [];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      role: session.role,
      difficulty: session.difficulty,
      generatedAt: new Date().toISOString(),
      report,
      sessionHistory
    }, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `gemini_interview_report_${session.role.replace(/\s+/g, "_")}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fade-in" style={{ maxWidth: "1000px", margin: "0 auto" }}>
      
      {/* Top Action Controls */}
      <div className="no-print" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div className="badge badge-emerald" style={{ fontSize: "0.85rem", padding: "0.35rem 0.85rem" }}>
          <CheckCircleIcon size={16} />
          <span>AI Interview Session Complete</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {onViewHistory && (
            <button className="btn btn-secondary" onClick={onViewHistory} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <ClockIcon size={16} />
              <span>Browse History</span>
            </button>
          )}
          <button className="btn btn-secondary" onClick={handleDownloadJson} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
            <DownloadIcon size={16} />
            <span>Export JSON</span>
          </button>
          <button className="btn btn-secondary" onClick={handlePrint} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
            <span>Print / PDF</span>
          </button>
          <button className="btn btn-outline" onClick={onRetake} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
            <RotateCcwIcon size={16} />
            <span>Retake Interview</span>
          </button>
          <button className="btn btn-primary" onClick={onSelectRole} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
            <span>Select Another Role</span>
          </button>
        </div>
      </div>

      {/* Main Executive Banner */}
      <div className="glass-card glow-card" style={{ padding: "2.25rem", marginBottom: "1.75rem", borderTop: "3px solid var(--accent-indigo)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1.5rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
              <span className={`badge badge-${badgeColor}`} style={{ fontSize: "0.85rem" }}>
                {performanceBadge}
              </span>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                {session.role} &bull; {session.difficulty} Difficulty
              </span>
            </div>
            <h1 style={{ fontSize: "2rem", fontWeight: "800", letterSpacing: "-0.02em", marginBottom: "0.5rem" }}>
              AI Interview Performance Report
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", maxWidth: "650px", lineHeight: 1.6 }}>
              {summaryAssessment}
            </p>
          </div>

          {/* Overall Score Circle */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            <div className={`score-circle ${badgeColor}`} style={{ width: "105px", height: "105px" }}>
              <span style={{ fontSize: "2.1rem", lineHeight: 1 }}>{overallScore}</span>
              <span style={{ fontSize: "0.7rem", fontWeight: "700", opacity: 0.85 }}>OVERALL / 10</span>
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
              {sessionHistory.length} Questions Evaluated by Gemini
            </span>
          </div>
        </div>
      </div>

      {/* 4 Rubric Competency Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "1.25rem",
        marginBottom: "1.75rem"
      }}>
        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            1. Technical Correctness
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: "800", color: "#818cf8", marginBottom: "0.5rem" }}>
            {dimensionalAverages.technicalAccuracy} <span style={{ fontSize: "0.9rem", color: "var(--text-dim)" }}>/ 10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${dimensionalAverages.technicalAccuracy * 10}%`, background: "var(--accent-indigo)" }} />
          </div>
        </div>

        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            2. Conceptual Understanding
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: "800", color: "#c084fc", marginBottom: "0.5rem" }}>
            {dimensionalAverages.structure} <span style={{ fontSize: "0.9rem", color: "var(--text-dim)" }}>/ 10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${dimensionalAverages.structure * 10}%`, background: "var(--accent-purple)" }} />
          </div>
        </div>

        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            3. Clarity of Explanation
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: "800", color: "#60a5fa", marginBottom: "0.5rem" }}>
            {dimensionalAverages.clarity} <span style={{ fontSize: "0.9rem", color: "var(--text-dim)" }}>/ 10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${dimensionalAverages.clarity * 10}%`, background: "var(--accent-blue)" }} />
          </div>
        </div>

        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            4. Completeness
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: "800", color: "#34d399", marginBottom: "0.5rem" }}>
            {dimensionalAverages.completeness} <span style={{ fontSize: "0.9rem", color: "var(--text-dim)" }}>/ 10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${dimensionalAverages.completeness * 10}%`, background: "var(--accent-emerald)" }} />
          </div>
        </div>
      </div>

      {/* Strongest vs Weak Technical Areas */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
        gap: "1.5rem",
        marginBottom: "1.75rem"
      }}>
        {/* Strongest Areas */}
        <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "3px solid var(--accent-emerald)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399", fontWeight: "700", marginBottom: "1rem", fontSize: "1.05rem" }}>
            <CheckCircleIcon size={20} />
            <span>Strongest Technical Areas</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {strongestTechnicalAreas.map((area, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.9rem", color: "#d1fae5", lineHeight: 1.5 }}>
                <span style={{ color: "#10b981", marginTop: "2px" }}>✓</span>
                <span>{area}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weak Technical Areas */}
        <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "3px solid var(--accent-amber)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: "700", marginBottom: "1rem", fontSize: "1.05rem" }}>
            <AlertTriangleIcon size={20} />
            <span>Weak Technical Areas</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {weakTechnicalAreas.map((area, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", fontSize: "0.9rem", color: "#fef3c7", lineHeight: 1.5 }}>
                <span style={{ color: "#f59e0b", marginTop: "2px" }}>!</span>
                <span>{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Concepts That Need Revision */}
      {conceptsNeedingRevision.length > 0 && (
        <div className="glass-card" style={{ padding: "1.5rem", marginBottom: "1.75rem", borderLeft: "3px solid var(--accent-rose)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fb7185", fontWeight: "700", fontSize: "1.05rem", marginBottom: "0.85rem" }}>
            <AlertTriangleIcon size={18} />
            <span>Concepts Identified by Gemini That Need Revision</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
            {conceptsNeedingRevision.map((concept, idx) => (
              <span key={idx} style={{
                background: "rgba(244, 63, 94, 0.12)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
                color: "#fecdd3",
                padding: "0.4rem 0.85rem",
                borderRadius: "0.5rem",
                fontSize: "0.85rem",
                fontWeight: "600"
              }}>
                {concept}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Personalized Learning Recommendations & Suggested Topics */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
        gap: "1.5rem",
        marginBottom: "2rem"
      }}>
        {/* Personalized Learning Recommendations */}
        <div className="glass-card" style={{ padding: "1.5rem", background: "rgba(99, 102, 241, 0.05)", border: "1px solid rgba(99, 102, 241, 0.25)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#c7d2fe", fontWeight: "700", fontSize: "1.05rem", marginBottom: "1rem" }}>
            <SparklesIcon size={18} />
            <span>Personalized Learning Recommendations</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {personalizedRecommendations.map((rec, idx) => (
              <div key={idx} style={{ background: "rgba(17, 24, 39, 0.7)", padding: "0.85rem 1rem", borderRadius: "0.6rem", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#818cf8", marginBottom: "0.25rem" }}>
                  Action Item {idx + 1}
                </div>
                <p style={{ fontSize: "0.875rem", color: "var(--text-main)", lineHeight: 1.5 }}>
                  {rec}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Suggested Topics for Preparation */}
        <div className="glass-card" style={{ padding: "1.5rem", background: "rgba(59, 130, 246, 0.05)", border: "1px solid rgba(59, 130, 246, 0.25)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#bfdbfe", fontWeight: "700", fontSize: "1.05rem", marginBottom: "1rem" }}>
            <BookOpenIcon size={18} />
            <span>Suggested Topics for Further Preparation</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {suggestedTopicsForPreparation.map((topic, idx) => (
              <div key={idx} style={{ background: "rgba(17, 24, 39, 0.7)", padding: "0.85rem 1rem", borderRadius: "0.6rem", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#60a5fa", marginBottom: "0.25rem" }}>
                  Priority Topic {idx + 1}
                </div>
                <p style={{ fontSize: "0.875rem", color: "var(--text-main)", lineHeight: 1.5 }}>
                  {topic}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Question-by-Question Detailed Review */}
      <div className="glass-card" style={{ padding: "1.75rem", marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "1.25rem" }}>
          Question-by-Question Session Review
        </h2>

        {/* Tab buttons */}
        <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", paddingBottom: "0.75rem", marginBottom: "1.25rem" }}>
          {sessionHistory.map((item, idx) => {
            const isSelected = activeTab === idx;
            const itemScore = item.evaluation?.score ?? "-";
            return (
              <button
                key={idx}
                type="button"
                className={`btn ${isSelected ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setActiveTab(idx)}
                style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", whiteSpace: "nowrap" }}
              >
                <span>Q{idx + 1}: {itemScore}/10</span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {sessionHistory[activeTab] && (
          <div style={{ background: "rgba(17, 24, 39, 0.6)", padding: "1.5rem", borderRadius: "0.75rem", border: "1px solid var(--border-subtle)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <span className="badge badge-indigo">
                {sessionHistory[activeTab].question?.category || "Question"}
              </span>
              <span style={{ fontWeight: "700", fontSize: "1rem", color: "#818cf8" }}>
                Score: {sessionHistory[activeTab].evaluation?.score || 0} / 10
              </span>
            </div>

            <h3 style={{ fontSize: "1.1rem", fontWeight: "700", marginBottom: "1.25rem", color: "#ffffff" }}>
              {sessionHistory[activeTab].question?.question}
            </h3>

            {/* Candidate Submitted Answer */}
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ fontSize: "0.8rem", fontWeight: "700", color: "var(--text-muted)", marginBottom: "0.4rem", textTransform: "uppercase" }}>
                Candidate Submitted Answer:
              </div>
              <div style={{ background: "rgba(0,0,0,0.3)", padding: "1rem", borderRadius: "0.5rem", fontSize: "0.9rem", lineHeight: 1.6, border: "1px solid rgba(255,255,255,0.05)" }}>
                {sessionHistory[activeTab].answer || "No answer recorded."}
              </div>
            </div>

            {/* Mistakes / Missing Concepts */}
            {sessionHistory[activeTab].evaluation?.explanationOfMistakes && (
              <div style={{ background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.15)", borderRadius: "0.5rem", padding: "1rem", marginBottom: "1.25rem" }}>
                <div style={{ color: "#f87171", fontWeight: "700", fontSize: "0.85rem", marginBottom: "0.4rem" }}>
                  AI Analysis of Mistakes or Missing Concepts:
                </div>
                <p style={{ fontSize: "0.88rem", color: "#fecaca", lineHeight: 1.6 }}>
                  {sessionHistory[activeTab].evaluation.explanationOfMistakes}
                </p>
              </div>
            )}

            {/* Improved Sample Answer */}
            {sessionHistory[activeTab].evaluation?.improvedSampleAnswer && (
              <div>
                <div style={{ fontSize: "0.8rem", fontWeight: "700", color: "#818cf8", marginBottom: "0.4rem", textTransform: "uppercase" }}>
                  Improved Model Answer:
                </div>
                <div style={{ background: "rgba(99, 102, 241, 0.08)", padding: "1rem", borderRadius: "0.5rem", fontSize: "0.875rem", lineHeight: 1.6, border: "1px solid rgba(99, 102, 241, 0.2)", whiteSpace: "pre-line" }}>
                  {sessionHistory[activeTab].evaluation.improvedSampleAnswer}
                </div>
              </div>
            )}

          </div>
        )}
      </div>

    </div>
  );
}
