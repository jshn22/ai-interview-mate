import React, { useState } from "react";
import { CheckCircleIcon, AlertTriangleIcon, SparklesIcon, ArrowRightIcon, BookOpenIcon } from "./Icons.jsx";

export default function FeedbackCard({ evaluation, onNextQuestion, isLastQuestion, isNextLoading, isGeneratingReport }) {
  const [copied, setCopied] = useState(false);
  const [showSampleAnswer, setShowSampleAnswer] = useState(true);

  if (!evaluation) return null;

  const score = evaluation.score || 0;
  const rating = evaluation.rating || "Evaluated";
  const strengths = evaluation.strengths || [];
  const areasOfImprovement = evaluation.areasOfImprovement || [];
  const explanationOfMistakes = evaluation.explanationOfMistakes || "";
  const sampleAnswer = evaluation.improvedSampleAnswer || "";

  const rubric = evaluation.rubricScores || {
    technicalCorrectness: score,
    conceptualUnderstanding: score,
    clarity: score,
    completeness: score
  };

  let scoreTheme = "blue";
  if (score >= 8.5) scoreTheme = "emerald";
  else if (score >= 7.0) scoreTheme = "blue";
  else if (score >= 5.0) scoreTheme = "amber";
  else scoreTheme = "rose";

  const handleCopy = () => {
    if (!sampleAnswer) return;
    navigator.clipboard.writeText(sampleAnswer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isActionLoading = isNextLoading || isGeneratingReport;

  return (
    <div className="glass-card glow-card fade-in" style={{ padding: "1.75rem", marginTop: "1.75rem", borderTop: "3px solid var(--accent-indigo)" }}>
      
      {/* Top Header: Score & Next CTA */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "1.25rem",
        paddingBottom: "1.5rem",
        borderBottom: "1px solid var(--border-subtle)",
        marginBottom: "1.5rem"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          {/* Circular Score Badge */}
          <div className={`score-circle ${scoreTheme}`}>
            <span style={{ fontSize: "1.65rem", lineHeight: 1 }}>{score}</span>
            <span style={{ fontSize: "0.62rem", fontWeight: "700", opacity: 0.85 }}>OUT OF 10</span>
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <span className={`badge badge-${scoreTheme}`}>
                {rating}
              </span>
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Gemini AI Evaluation
              </span>
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: "700" }}>
              {score >= 8.5
                ? "Outstanding Answer — Strong Technical Mastery"
                : score >= 7.0
                ? "Good Answer with Clear Understanding"
                : score >= 5.0
                ? "Adequate Attempt — Key Nuances Missing"
                : "Foundational Revision Needed"}
            </h3>
          </div>
        </div>

        {/* Adaptive Next Question / Final Report CTA */}
        <button
          className="btn btn-primary"
          onClick={onNextQuestion}
          disabled={isActionLoading}
          style={{ padding: "0.75rem 1.75rem", fontSize: "0.95rem" }}
        >
          {isGeneratingReport ? (
            <span className="pulse-glow">Gemini is synthesizing final report...</span>
          ) : isNextLoading ? (
            <span className="pulse-glow">Gemini is adapting next question...</span>
          ) : (
            <>
              <span>{isLastQuestion ? "Generate Final Performance Report" : "Proceed to Next Question (Adaptive)"}</span>
              <ArrowRightIcon size={18} />
            </>
          )}
        </button>
      </div>

      {/* 4 Rubric Dimensional Competency Bars */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "1rem",
        marginBottom: "1.75rem",
        background: "rgba(17, 24, 39, 0.55)",
        padding: "1.25rem",
        borderRadius: "0.75rem",
        border: "1px solid var(--border-subtle)"
      }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.35rem" }}>
            <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>1. Technical Correctness</span>
            <span style={{ fontWeight: "700", color: "#818cf8" }}>{rubric.technicalCorrectness}/10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${rubric.technicalCorrectness * 10}%`, background: "var(--accent-indigo)", borderRadius: "3px" }} />
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.35rem" }}>
            <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>2. Conceptual Understanding</span>
            <span style={{ fontWeight: "700", color: "#c084fc" }}>{rubric.conceptualUnderstanding}/10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${rubric.conceptualUnderstanding * 10}%`, background: "var(--accent-purple)", borderRadius: "3px" }} />
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.35rem" }}>
            <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>3. Clarity of Explanation</span>
            <span style={{ fontWeight: "700", color: "#60a5fa" }}>{rubric.clarity}/10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${rubric.clarity * 10}%`, background: "var(--accent-blue)", borderRadius: "3px" }} />
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.35rem" }}>
            <span style={{ color: "var(--text-muted)", fontWeight: "600" }}>4. Completeness</span>
            <span style={{ fontWeight: "700", color: "#34d399" }}>{rubric.completeness}/10</span>
          </div>
          <div style={{ height: "6px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${rubric.completeness * 10}%`, background: "var(--accent-emerald)", borderRadius: "3px" }} />
          </div>
        </div>
      </div>

      {/* Strengths & Areas of Improvement Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        gap: "1.25rem",
        marginBottom: "1.5rem"
      }}>
        {/* Strengths */}
        <div style={{
          background: "rgba(16, 185, 129, 0.05)",
          border: "1px solid rgba(16, 185, 129, 0.2)",
          borderRadius: "0.75rem",
          padding: "1.25rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399", fontWeight: "700", marginBottom: "0.85rem", fontSize: "0.95rem" }}>
            <CheckCircleIcon size={18} />
            <span>Specific Strengths</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {strengths.map((s, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.875rem", color: "#d1fae5", lineHeight: 1.5 }}>
                <span style={{ color: "#10b981", marginTop: "2px" }}>✓</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Areas of Improvement */}
        <div style={{
          background: "rgba(245, 158, 11, 0.05)",
          border: "1px solid rgba(245, 158, 11, 0.2)",
          borderRadius: "0.75rem",
          padding: "1.25rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: "700", marginBottom: "0.85rem", fontSize: "0.95rem" }}>
            <AlertTriangleIcon size={18} />
            <span>Areas of Improvement</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {areasOfImprovement.map((w, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.875rem", color: "#fef3c7", lineHeight: 1.5 }}>
                <span style={{ color: "#f59e0b", marginTop: "2px" }}>!</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Detailed Explanation of Mistakes or Missing Concepts */}
      {explanationOfMistakes && (
        <div style={{
          background: "rgba(239, 68, 68, 0.05)",
          border: "1px solid rgba(239, 68, 68, 0.2)",
          borderRadius: "0.75rem",
          padding: "1.25rem",
          marginBottom: "1.5rem"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#f87171", fontWeight: "700", fontSize: "0.95rem", marginBottom: "0.5rem" }}>
            <AlertTriangleIcon size={18} />
            <span>Detailed Explanation of Mistakes or Missing Concepts</span>
          </div>
          <p style={{ fontSize: "0.88rem", color: "#fecaca", lineHeight: 1.6 }}>
            {explanationOfMistakes}
          </p>
        </div>
      )}

      {/* Improved Sample Answer */}
      {sampleAnswer && (
        <div style={{
          background: "rgba(17, 24, 39, 0.9)",
          border: "1px solid rgba(99, 102, 241, 0.25)",
          borderRadius: "0.75rem",
          overflow: "hidden"
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.85rem 1.25rem",
            background: "rgba(99, 102, 241, 0.12)",
            borderBottom: "1px solid rgba(99, 102, 241, 0.18)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#c7d2fe", fontWeight: "700", fontSize: "0.9rem" }}>
              <SparklesIcon size={16} />
              <span>AI Improved Sample Answer</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopy}
                style={{ padding: "0.3rem 0.65rem", fontSize: "0.75rem" }}
              >
                {copied ? "Copied!" : "Copy Answer"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowSampleAnswer(!showSampleAnswer)}
                style={{ padding: "0.3rem 0.65rem", fontSize: "0.75rem" }}
              >
                {showSampleAnswer ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {showSampleAnswer && (
            <div style={{ padding: "1.25rem", fontSize: "0.9rem", color: "var(--text-main)", lineHeight: 1.7, whiteSpace: "pre-line" }}>
              {sampleAnswer}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
