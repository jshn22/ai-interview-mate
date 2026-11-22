import React, { useEffect } from "react";
import { AlertTriangleIcon, XIcon, RotateCcwIcon } from "./Icons.jsx";

export default function ConfirmExitModal({
  isOpen,
  onClose,
  onConfirm,
  role = "Developer",
  currentQuestionIndex = 0,
  totalQuestions = 3
}) {
  // Close modal on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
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
          maxWidth: "480px",
          padding: "1.75rem",
          border: "1px solid rgba(244, 63, 94, 0.35)",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.6), 0 0 25px rgba(244, 63, 94, 0.15)",
          position: "relative"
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
          title="Dismiss"
        >
          <XIcon size={20} />
        </button>

        {/* Modal Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "1.25rem" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "rgba(244, 63, 94, 0.15)",
              border: "1px solid rgba(244, 63, 94, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fb7185",
              flexShrink: 0
            }}
          >
            <AlertTriangleIcon size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "700", color: "#fff" }}>
              Exit Ongoing Interview?
            </h3>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
              {role} &bull; Question {currentQuestionIndex + 1} of {totalQuestions}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ marginBottom: "1.5rem" }}>
          <p style={{ fontSize: "0.925rem", color: "var(--text-dim)", lineHeight: 1.55, margin: "0 0 1rem 0" }}>
            You have an interview session actively in progress. If you exit or restart now, your current answers, response timer, and Gemini AI evaluations will be discarded.
          </p>

          <div
            style={{
              background: "rgba(245, 158, 11, 0.1)",
              border: "1px solid rgba(245, 158, 11, 0.3)",
              borderRadius: "0.55rem",
              padding: "0.75rem 1rem",
              fontSize: "0.825rem",
              color: "#fde68a",
              lineHeight: 1.45,
              display: "flex",
              alignItems: "flex-start",
              gap: "0.5rem"
            }}
          >
            <span style={{ fontSize: "1rem" }}>⚠️</span>
            <span>
              <strong>Progress cannot be recovered</strong> once you return to the role selection screen.
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.75rem" }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            style={{ padding: "0.6rem 1.15rem", fontSize: "0.875rem" }}
          >
            Continue Interview
          </button>

          <button
            type="button"
            className="btn"
            onClick={onConfirm}
            style={{
              padding: "0.6rem 1.15rem",
              fontSize: "0.875rem",
              background: "linear-gradient(135deg, #f43f5e, #be123c)",
              color: "#ffffff",
              border: "1px solid rgba(244, 63, 94, 0.5)",
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              cursor: "pointer"
            }}
          >
            <RotateCcwIcon size={15} />
            <span>Exit & Reset Progress</span>
          </button>
        </div>
      </div>
    </div>
  );
}
