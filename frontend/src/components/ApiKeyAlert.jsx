import React from "react";
import { AlertTriangleIcon, SettingsIcon, SparklesIcon } from "./Icons.jsx";

export default function ApiKeyAlert({ error, onOpenSettings }) {
  if (!error) return null;

  const isKeyError = error.includes("API key") || error.includes("GEMINI_API_KEY") || error.includes("MISSING_API_KEY") || error.includes("INVALID_API_KEY");

  return (
    <div className="glass-card fade-in" style={{
      padding: "1.25rem 1.5rem",
      marginBottom: "1.5rem",
      background: "rgba(244, 63, 94, 0.08)",
      border: "1px solid rgba(244, 63, 94, 0.3)",
      borderLeft: "4px solid var(--accent-rose)",
      borderRadius: "0.75rem"
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", flex: 1 }}>
          <div style={{ color: "#fb7185", marginTop: "2px" }}>
            <AlertTriangleIcon size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: "0.95rem", fontWeight: "700", color: "#fecdd3", marginBottom: "0.25rem" }}>
              {isKeyError ? "Google Gemini API Key Required" : "AI Request Error"}
            </h4>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
              {error}
            </p>
            {isKeyError && (
              <p style={{ fontSize: "0.78rem", color: "var(--text-dim)", marginTop: "0.4rem" }}>
                Add <code>GEMINI_API_KEY=your_key_here</code> to <code>backend/.env</code> or enter it directly via the settings modal.
              </p>
            )}
          </div>
        </div>

        {isKeyError && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenSettings}
            style={{ fontSize: "0.85rem", padding: "0.5rem 1rem", background: "linear-gradient(135deg, #f43f5e, #e11d48)" }}
          >
            <SettingsIcon size={15} />
            <span>Configure Gemini Key</span>
          </button>
        )}
      </div>
    </div>
  );
}
