import React, { useState, useEffect, useCallback, useRef } from "react";
import FeedbackCard from "./FeedbackCard.jsx";
import { ClockIcon, MicIcon, SparklesIcon, AlertTriangleIcon } from "./Icons.jsx";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition.js";

export default function InterviewRoom({
  session,
  currentQuestionIndex,
  onEvaluateAnswer,
  onNextQuestion,
  onExit,
  isEvaluating,
  isNextLoading,
  isGeneratingReport
}) {
  const [answerText, setAnswerText] = useState("");
  const [validationError, setValidationError] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [clipboardWarning, setClipboardWarning] = useState("");
  const clipboardTimerRef = useRef(null);
  const isSubmittingRef = useRef(false);

  // Reset synchronous submission lock when evaluation state completes
  useEffect(() => {
    if (!isEvaluating) {
      isSubmittingRef.current = false;
    }
  }, [isEvaluating]);

  // Trigger temporary notification when copying/pasting is blocked
  const triggerClipboardWarning = useCallback((action) => {
    setClipboardWarning(`${action} is disabled for interview integrity. Please type or use voice dictation.`);
    if (clipboardTimerRef.current) clearTimeout(clipboardTimerRef.current);
    clipboardTimerRef.current = setTimeout(() => {
      setClipboardWarning("");
    }, 3500);
  }, []);

  const questions = session.questions || [];
  const currentQuestion = questions[currentQuestionIndex] || {};
  const currentEvaluation = session.sessionHistory?.[currentQuestionIndex]?.evaluation || null;
  const isLastQuestion = currentQuestionIndex >= session.totalQuestions - 1;

  // Callback to append finalized speech cleanly without duplicate words
  const handleFinalTranscript = useCallback((finalChunk) => {
    setAnswerText((prev) => {
      const trimmedPrev = (prev || "").trim();
      const trimmedChunk = (finalChunk || "").trim();
      if (!trimmedChunk) return prev;
      return trimmedPrev ? `${trimmedPrev} ${trimmedChunk}` : trimmedChunk;
    });
    setValidationError("");
  }, []);

  // Web Speech API Voice Dictation Hook
  const {
    isListening,
    interimTranscript,
    error: speechError,
    isSupported: isSpeechSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition({
    onFinalTranscript: handleFinalTranscript,
    lang: "en-US"
  });

  // Restore answer when question index or session history changes
  useEffect(() => {
    // Stop any active listening and clear interim buffers on question change
    stopListening();
    resetTranscript();
    setClipboardWarning("");

    if (session.sessionHistory && session.sessionHistory[currentQuestionIndex]) {
      setAnswerText(session.sessionHistory[currentQuestionIndex].answer || "");
    } else {
      setAnswerText("");
    }
    setValidationError("");
    setElapsedSeconds(0);
    setShowHint(false);
  }, [currentQuestionIndex, session.sessionHistory, stopListening, resetTranscript]);

  // Block keyboard shortcuts (Ctrl+C, Ctrl+V, Ctrl+X, Cmd+C, Cmd+V, Cmd+X, Shift/Ctrl+Insert)
  const handleAnswerKeyDown = (e) => {
    const isModifier = e.ctrlKey || e.metaKey;

    if (isModifier) {
      const key = e.key.toLowerCase();
      if (key === "c") {
        e.preventDefault();
        triggerClipboardWarning("Copying (Ctrl+C / Cmd+C)");
        return;
      }
      if (key === "v") {
        e.preventDefault();
        triggerClipboardWarning("Pasting (Ctrl+V / Cmd+V)");
        return;
      }
      if (key === "x") {
        e.preventDefault();
        triggerClipboardWarning("Cutting (Ctrl+X / Cmd+X)");
        return;
      }
      if (e.key === "Insert") {
        e.preventDefault();
        triggerClipboardWarning("Copying (Ctrl+Insert)");
        return;
      }
    }

    if (e.shiftKey) {
      if (e.key === "Insert") {
        e.preventDefault();
        triggerClipboardWarning("Pasting (Shift+Insert)");
        return;
      }
      if (e.key === "Delete") {
        e.preventDefault();
        triggerClipboardWarning("Cutting (Shift+Delete)");
        return;
      }
    }
  };

  // Elapsed timer per question
  useEffect(() => {
    if (currentEvaluation) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [currentQuestionIndex, currentEvaluation]);

  const toggleListening = () => {
    if (isEvaluating) return;

    if (!isSpeechSupported) {
      alert("Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, Brave, or Safari, or type your answer directly.");
      return;
    }

    if (isListening) {
      stopListening();
    } else {
      setValidationError("");
      startListening();
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? "0" : ""}${rem}`;
  };

  const wordCount = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;

  const handleSubmit = (e) => {
    e.preventDefault();

    // 1. Prevent duplicate submissions while AI feedback is being generated
    if (isEvaluating || isSubmittingRef.current) {
      return;
    }

    // Capture any pending in-flight interim speech before stopping
    let currentAnswer = (answerText || "").trim();
    if (interimTranscript && interimTranscript.trim()) {
      currentAnswer = currentAnswer ? `${currentAnswer} ${interimTranscript.trim()}` : interimTranscript.trim();
      setAnswerText(currentAnswer);
    }

    // 2. Prevent empty or whitespace-only submissions
    if (!currentAnswer) {
      setValidationError("Please enter an answer before submitting. Empty or whitespace-only submissions cannot be evaluated by Gemini.");
      return;
    }

    // 3. Prevent trivial answers too short for proper AI evaluation
    if (currentAnswer.length < 15) {
      setValidationError("Your answer is too short (under 15 characters). Please provide a more detailed technical explanation.");
      return;
    }

    // Set synchronous lock immediately to block rapid multi-clicks
    isSubmittingRef.current = true;
    setValidationError("");

    if (isListening) {
      stopListening();
    }

    onEvaluateAnswer({
      questionIndex: currentQuestionIndex,
      answer: currentAnswer,
      elapsedSeconds
    });
  };

  const progressPercentage = Math.round(((currentQuestionIndex + 1) / session.totalQuestions) * 100);

  return (
    <div className="fade-in" style={{ maxWidth: "960px", margin: "0 auto" }}>
      
      {/* Top Session Progress Bar */}
      <div className="glass-card" style={{ padding: "1rem 1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>
              Question {currentQuestionIndex + 1} of {session.totalQuestions}
            </span>
            <span className="badge badge-indigo">
              {session.role}
            </span>
            <span className={`badge ${session.difficulty === "Easy" ? "badge-emerald" : session.difficulty === "Hard" ? "badge-rose" : "badge-blue"}`}>
              {session.difficulty}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
              <ClockIcon size={15} />
              <span>{formatTime(elapsedSeconds)}</span>
            </div>
            <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "#818cf8" }}>
              {progressPercentage}% Completed
            </span>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="btn btn-outline"
                style={{
                  padding: "0.3rem 0.65rem",
                  fontSize: "0.75rem",
                  borderColor: "rgba(244, 63, 94, 0.35)",
                  color: "#fda4af"
                }}
                title="Exit interview and return to role selection"
              >
                Exit Session
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar Track */}
        <div style={{ height: "6px", background: "rgba(255, 255, 255, 0.08)", borderRadius: "3px", overflow: "hidden" }}>
          <div style={{
            height: "100%",
            width: `${progressPercentage}%`,
            background: "linear-gradient(90deg, var(--accent-indigo), var(--accent-blue))",
            transition: "width 0.3s ease",
            borderRadius: "3px"
          }} />
        </div>
      </div>

      {/* Adaptive Reason Indicator if provided by Gemini */}
      {currentQuestion.adaptiveReasoning && (
        <div style={{
          background: "rgba(99, 102, 241, 0.1)",
          border: "1px solid rgba(99, 102, 241, 0.25)",
          borderRadius: "0.65rem",
          padding: "0.65rem 1rem",
          marginBottom: "1rem",
          fontSize: "0.85rem",
          color: "#c7d2fe",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem"
        }}>
          <SparklesIcon size={16} />
          <span><strong>AI Adaptive Branching: </strong>{currentQuestion.adaptiveReasoning}</span>
        </div>
      )}

      {/* Question Card */}
      <div className="glass-card glow-card" style={{ padding: "2rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <span className="badge badge-blue">
            {currentQuestion.category || "Technical Interview"}
          </span>
          {currentQuestion.interviewerHint && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowHint(!showHint)}
              style={{ fontSize: "0.75rem", padding: "0.3rem 0.65rem" }}
            >
              <SparklesIcon size={13} />
              <span>{showHint ? "Hide Hint" : "Interviewer Hint"}</span>
            </button>
          )}
        </div>

        <h2 style={{ fontSize: "1.45rem", fontWeight: "700", lineHeight: 1.45, marginBottom: "1rem", color: "#ffffff" }}>
          {currentQuestion.question}
        </h2>

        {/* Expandable Interviewer Hint */}
        {showHint && currentQuestion.interviewerHint && (
          <div style={{
            background: "rgba(99, 102, 241, 0.08)",
            border: "1px solid rgba(99, 102, 241, 0.25)",
            borderRadius: "0.65rem",
            padding: "0.85rem 1rem",
            fontSize: "0.85rem",
            color: "#c7d2fe",
            marginBottom: "1rem",
            lineHeight: 1.5
          }}>
            <strong style={{ color: "#818cf8" }}>Interviewer Hint: </strong>
            {currentQuestion.interviewerHint}
          </div>
        )}

        {/* Expected Focus Areas */}
        {currentQuestion.expectedKeyPoints && currentQuestion.expectedKeyPoints.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.75rem", color: "var(--text-dim)" }}>
            <span>Gemini focus criteria:</span>
            {currentQuestion.expectedKeyPoints.map((kp, idx) => (
              <span key={idx} style={{ background: "rgba(255, 255, 255, 0.05)", padding: "0.2rem 0.5rem", borderRadius: "0.35rem" }}>
                {kp}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Answer Submission Form */}
      <form onSubmit={handleSubmit} className="glass-card" style={{ padding: "1.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <label style={{ fontWeight: "700", fontSize: "1rem" }}>
              Your Answer:
            </label>
            <span
              className="badge"
              style={{
                fontSize: "0.68rem",
                padding: "0.15rem 0.45rem",
                background: "rgba(244, 63, 94, 0.08)",
                border: "1px solid rgba(244, 63, 94, 0.25)",
                color: "#fda4af"
              }}
              title="Copy, cut, and paste are disabled to preserve interview integrity"
            >
              🔒 Integrity Mode (No Paste)
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              className={`btn ${isListening ? "btn-primary pulse-glow" : "btn-secondary"}`}
              onClick={toggleListening}
              disabled={isEvaluating}
              style={{
                padding: "0.45rem 0.95rem",
                fontSize: "0.825rem",
                border: isListening ? "1px solid #f43f5e" : "1px solid var(--border-subtle)",
                background: isListening ? "linear-gradient(135deg, #f43f5e, #e11d48)" : undefined,
                opacity: isEvaluating ? 0.5 : 1,
                cursor: isEvaluating ? "not-allowed" : "pointer"
              }}
              title={
                isEvaluating
                  ? "Cannot record while evaluation is in progress"
                  : (isListening ? "Click to stop dictation" : "Dictate your answer using speech recognition")
              }
            >
              <MicIcon size={15} />
              <span>{isListening ? "Stop Listening" : "Voice Dictate"}</span>
            </button>

            <span style={{ fontSize: "0.8rem", color: wordCount < 30 ? "var(--accent-amber)" : "var(--accent-emerald)" }}>
              {wordCount} words ({answerText.length} chars)
            </span>
          </div>
        </div>

        {/* Live Listening Banner with Waveform */}
        {isListening && (
          <div className="live-listening-banner">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <div className="rec-dot" />
              <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "#fecdd3" }}>
                Live Listening &bull; Speak clearly at your natural pace (pauses are supported)
              </span>
            </div>
            <div className="sound-wave">
              <div className="sound-bar" />
              <div className="sound-bar" />
              <div className="sound-bar" />
              <div className="sound-bar" />
              <div className="sound-bar" />
            </div>
          </div>
        )}

        {/* Interim Live Preview Bubble */}
        {interimTranscript && (
          <div className="interim-preview-bubble">
            <SparklesIcon size={16} style={{ color: "#818cf8", marginTop: "2px", flexShrink: 0 }} />
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "#a5b4fc", display: "block", marginBottom: "0.15rem" }}>
                Hearing Now (Live):
              </span>
              <span className="interim-text">"{interimTranscript}"</span>
            </div>
          </div>
        )}

        {/* Clipboard Integrity Violation Warning Banner */}
        {clipboardWarning && (
          <div style={{
            background: "rgba(245, 158, 11, 0.12)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            borderRadius: "0.5rem",
            padding: "0.55rem 0.85rem",
            marginBottom: "0.85rem",
            fontSize: "0.825rem",
            color: "#fde68a",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            animation: "fadeIn 0.2s ease"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertTriangleIcon size={16} style={{ color: "#f59e0b", flexShrink: 0 }} />
              <span>{clipboardWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setClipboardWarning("")}
              style={{ background: "none", border: "none", color: "#fde68a", cursor: "pointer", fontSize: "0.75rem", textDecoration: "underline" }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Speech Recognition Error Banner */}
        {speechError && (
          <div style={{
            background: "rgba(244, 63, 94, 0.1)",
            border: "1px solid rgba(244, 63, 94, 0.3)",
            borderRadius: "0.5rem",
            padding: "0.6rem 0.85rem",
            marginBottom: "0.85rem",
            fontSize: "0.825rem",
            color: "#fecdd3",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <AlertTriangleIcon size={16} style={{ color: "#fb7185", flexShrink: 0 }} />
              <span>{speechError}</span>
            </div>
            <button
              type="button"
              onClick={resetTranscript}
              style={{ background: "none", border: "none", color: "#fda4af", cursor: "pointer", fontSize: "0.75rem", textDecoration: "underline" }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Unsupported Browser Warning */}
        {!isSpeechSupported && (
          <div style={{
            fontSize: "0.78rem",
            color: "var(--text-muted)",
            marginBottom: "0.65rem",
            background: "rgba(255, 255, 255, 0.04)",
            padding: "0.45rem 0.75rem",
            borderRadius: "0.4rem"
          }}>
            ℹ️ Speech recognition is not supported in this browser. Please type your answer directly or use Google Chrome / Microsoft Edge.
          </div>
        )}

        <textarea
          className="input-field"
          style={{
            minHeight: "180px",
            fontSize: "0.95rem",
            borderColor: validationError ? "#f43f5e" : undefined,
            boxShadow: validationError ? "0 0 0 3px rgba(244, 63, 94, 0.25)" : undefined,
            transition: "border-color 0.2s ease, box-shadow 0.2s ease",
            opacity: isEvaluating ? 0.75 : 1,
            cursor: isEvaluating ? "not-allowed" : "text"
          }}
          placeholder="Articulate your answer clearly. Explain core definitions, underlying runtime mechanics, relevant trade-offs, and practical code/architecture scenarios..."
          value={answerText}
          onChange={(e) => {
            setAnswerText(e.target.value);
            if (validationError) setValidationError("");
          }}
          onCopy={(e) => {
            e.preventDefault();
            triggerClipboardWarning("Copying");
          }}
          onCut={(e) => {
            e.preventDefault();
            triggerClipboardWarning("Cutting");
          }}
          onPaste={(e) => {
            e.preventDefault();
            triggerClipboardWarning("Pasting");
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            triggerClipboardWarning("Right-click context menu");
          }}
          onKeyDown={handleAnswerKeyDown}
          disabled={isEvaluating}
        />

        {/* Post-dictation editing guidance */}
        {!isListening && answerText.trim() && !currentEvaluation && (
          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
            ✏️ You can review and edit your transcribed answer above before submitting.
          </div>
        )}

        {/* Enhanced Prominent Validation Error Banner */}
        {validationError && (
          <div
            className="shake-animation"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              color: "#fecdd3",
              background: "rgba(244, 63, 94, 0.12)",
              border: "1px solid rgba(244, 63, 94, 0.4)",
              borderRadius: "0.55rem",
              padding: "0.75rem 1rem",
              fontSize: "0.875rem",
              marginTop: "0.85rem",
              animation: "fadeIn 0.2s ease"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <AlertTriangleIcon size={18} style={{ color: "#fb7185", flexShrink: 0 }} />
              <span style={{ fontWeight: 500 }}>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError("")}
              style={{
                background: "none",
                border: "none",
                color: "#fda4af",
                cursor: "pointer",
                fontSize: "0.75rem",
                textDecoration: "underline",
                flexShrink: 0
              }}
            >
              Dismiss
            </button>
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1.25rem", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            Google Gemini evaluates your answer across <strong>Technical Correctness</strong>, <strong>Conceptual Understanding</strong>, <strong>Clarity</strong>, and <strong>Completeness</strong>.
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {answerText && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setAnswerText("");
                  setValidationError("");
                }}
                disabled={isEvaluating}
                style={{ fontSize: "0.85rem", padding: "0.5rem 0.9rem", opacity: isEvaluating ? 0.5 : 1 }}
              >
                Clear
              </button>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isEvaluating}
              style={{
                minWidth: "220px",
                opacity: isEvaluating ? 0.85 : 1,
                cursor: isEvaluating ? "not-allowed" : "pointer"
              }}
              title={
                isEvaluating
                  ? "Gemini is currently evaluating your answer, please wait..."
                  : (!answerText.trim() ? "Please enter an answer before submitting" : "Submit answer to Gemini")
              }
            >
              {isEvaluating ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.55rem" }}>
                  <span
                    style={{
                      width: "14px",
                      height: "14px",
                      border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff",
                      borderRadius: "50%",
                      display: "inline-block",
                      animation: "spin 0.8s linear infinite"
                    }}
                  />
                  <span className="pulse-glow">Gemini is evaluating...</span>
                </div>
              ) : (
                <>
                  <SparklesIcon size={18} />
                  <span>{currentEvaluation ? "Re-evaluate with Gemini" : "Submit to Gemini"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Immediate AI Feedback Card */}
      {currentEvaluation && (
        <FeedbackCard
          evaluation={currentEvaluation}
          onNextQuestion={onNextQuestion}
          isLastQuestion={isLastQuestion}
          isNextLoading={isNextLoading}
          isGeneratingReport={isGeneratingReport}
        />
      )}

    </div>
  );
}
