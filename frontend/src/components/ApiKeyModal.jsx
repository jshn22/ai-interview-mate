import React, { useState } from "react";
import axios from "axios";
import { SparklesIcon, XIcon, CheckCircleIcon, AlertTriangleIcon } from "./Icons.jsx";

const API_BASE = "http://localhost:5000";

export default function ApiKeyModal({ isOpen, onClose, currentKey, backendHasKey, onSaveKey }) {
  const [keyInput, setKeyInput] = useState(currentKey || "");
  const [testStatus, setTestStatus] = useState(null); // { success: boolean, message: string } | null
  const [isTesting, setIsTesting] = useState(false);

  if (!isOpen) return null;

  const handleTestKey = async () => {
    // If input is empty but backend has key in .env, test the backend .env key!
    const keyToTest = keyInput.trim() || "";

    setIsTesting(true);
    setTestStatus(null);

    try {
      const res = await axios.post(`${API_BASE}/api/config/check-key`, {
        apiKey: keyToTest
      });
      const activeInfo = res.data?.details?.activeModel ? ` (Model: ${res.data.details.activeModel})` : "";
      setTestStatus({
        success: true,
        message: `${res.data.message || "Connection active!"}${activeInfo}`
      });
    } catch (err) {
      const msg = err.response?.data?.error || err.message || "Failed to connect to Google Gemini.";
      setTestStatus({ success: false, message: msg });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveKey(keyInput.trim());
    onClose();
  };

  const handleClear = () => {
    setKeyInput("");
    onSaveKey("");
    setTestStatus(null);
  };

  return (
    <div style={{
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
    }}>
      <div className="glass-card glow-card fade-in" style={{ maxWidth: "540px", width: "100%", padding: "2rem", position: "relative" }}>
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            position: "absolute",
            top: "1.25rem",
            right: "1.25rem",
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            cursor: "pointer",
            padding: "0.25rem"
          }}
        >
          <XIcon size={20} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
          <SparklesIcon size={22} className="pulse-glow" style={{ color: "#818cf8" }} />
          <h2 style={{ fontSize: "1.35rem", fontWeight: "700" }}>Google Gemini API Configuration</h2>
        </div>

        <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginBottom: "1rem", lineHeight: 1.5 }}>
          This application is <strong>100% AI-driven</strong>. Every interview question, answer evaluation, adaptive difficulty branch, and personalized recommendation is generated in real-time by the <strong>Google Gemini API</strong>.
        </p>

        {/* Backend .env status banner */}
        {backendHasKey && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.6rem 0.85rem",
            borderRadius: "0.5rem",
            fontSize: "0.8rem",
            marginBottom: "1.25rem",
            background: "rgba(16, 185, 129, 0.1)",
            border: "1px solid rgba(16, 185, 129, 0.25)",
            color: "#34d399"
          }}>
            <CheckCircleIcon size={15} />
            <span>Active API key detected in <code>backend/.env</code>. The application is ready to use!</span>
          </div>
        )}

        <form onSubmit={handleSave}>
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "0.5rem", color: "var(--text-main)" }}>
              {backendHasKey ? "Override with Custom Key (Optional):" : "Google Gemini API Key:"}
            </label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="password"
                className="input-field"
                placeholder={backendHasKey ? "Using backend/.env key (or paste to override)" : "AIzaSy..."}
                value={keyInput}
                onChange={(e) => {
                  setKeyInput(e.target.value);
                  if (testStatus) setTestStatus(null);
                }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleTestKey}
                disabled={isTesting || (!keyInput.trim() && !backendHasKey)}
                style={{ fontSize: "0.8rem", whiteSpace: "nowrap", padding: "0.5rem 0.85rem" }}
              >
                {isTesting ? "Testing..." : "Test Connection"}
              </button>
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginTop: "0.4rem" }}>
              Key is stored securely in <code>backend/.env</code> as <code>GEMINI_API_KEY</code>.
            </div>
          </div>

          {testStatus && (
            <div style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "0.5rem",
              padding: "0.65rem 0.85rem",
              borderRadius: "0.5rem",
              fontSize: "0.85rem",
              marginBottom: "1rem",
              background: testStatus.success ? "rgba(16, 185, 129, 0.1)" : "rgba(244, 63, 94, 0.1)",
              border: `1px solid ${testStatus.success ? "rgba(16, 185, 129, 0.25)" : "rgba(244, 63, 94, 0.25)"}`,
              color: testStatus.success ? "#34d399" : "#fb7185",
              lineHeight: 1.4
            }}>
              <div style={{ marginTop: "2px" }}>
                {testStatus.success ? <CheckCircleIcon size={16} /> : <AlertTriangleIcon size={16} />}
              </div>
              <div>{testStatus.message}</div>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            {currentKey && (
              <button type="button" className="btn btn-outline" onClick={handleClear} style={{ fontSize: "0.85rem", padding: "0.5rem 0.85rem" }}>
                Use .env Key
              </button>
            )}
            <div style={{ display: "flex", gap: "0.75rem", marginLeft: "auto" }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} style={{ fontSize: "0.85rem", padding: "0.5rem 1rem" }}>
                Close
              </button>
              {keyInput.trim() && (
                <button type="submit" className="btn btn-primary" style={{ fontSize: "0.85rem", padding: "0.5rem 1.25rem" }}>
                  Save Custom Key
                </button>
              )}
            </div>
          </div>
        </form>

      </div>
    </div>
  );
}
