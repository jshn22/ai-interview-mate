import React, { useState } from "react";
import { RoleIcon, ArrowRightIcon, SparklesIcon } from "./Icons.jsx";

const STUDENT_ROLES = [
  {
    id: "frontend",
    title: "Frontend Developer",
    icon: "layout",
    tagline: "React, Modern JavaScript (ES6+), DOM APIs & Web Vitals",
    description: "Focuses on building responsive, interactive user interfaces with React, state management, and modern browser rendering techniques.",
    curriculum: ["React 19 & Hooks", "JavaScript ES6+", "DOM & Events", "CSS Box Model", "Web Performance"]
  },
  {
    id: "backend",
    title: "Backend Developer",
    icon: "server",
    tagline: "Node.js, Express, REST APIs & Databases",
    description: "Tests server-side architecture, non-blocking asynchronous I/O, database design (SQL & NoSQL), and secure token authentication.",
    curriculum: ["Node.js Event Loop", "Express Middleware", "RESTful Architecture", "SQL & MongoDB", "JWT Auth"]
  },
  {
    id: "fullstack",
    title: "Full Stack Developer",
    icon: "layers",
    tagline: "End-to-End Web Lifecycle, SSR & Real-Time Web",
    description: "Evaluates end-to-end integration between React frontends and Node.js backends, rendering strategies (SSR/CSR), and security.",
    curriculum: ["Client-Server Request Flow", "SSR vs CSR", "WebSockets", "CORS & XSS Security", "API Contracts"]
  },
  {
    id: "python",
    title: "Python Developer",
    icon: "cpu",
    tagline: "Core Python, OOP, Generators & CPython Internals",
    description: "Deep dive into Pythonic design, data structures, generators, decorators, memory management, and the Global Interpreter Lock (GIL).",
    curriculum: ["Data Structures (List/Tuple/Dict)", "Generators & Yield", "Decorators", "CPython GIL", "Garbage Collection"]
  }
];

const DIFFICULTY_LEVELS = [
  {
    id: "Easy",
    label: "Easy",
    badge: "badge-emerald",
    desc: "Foundational syntax, core language constructs, and primary API definitions."
  },
  {
    id: "Medium",
    label: "Medium",
    badge: "badge-blue",
    desc: "Practical implementation scenarios, component architecture, and common debugging."
  },
  {
    id: "Hard",
    label: "Hard",
    badge: "badge-rose",
    desc: "Underlying runtime mechanics, system trade-offs, concurrency, and performance optimization."
  }
];

const QUESTION_LENGTHS = [
  { count: 3, label: "Quick Session (3 Questions)", estimate: "~15 mins" },
  { count: 5, label: "Standard Session (5 Questions)", estimate: "~25 mins" },
  { count: 7, label: "Comprehensive (7 Questions)", estimate: "~40 mins" }
];

export default function RoleSelector({ onStartInterview, isLoading }) {
  const [selectedRole, setSelectedRole] = useState(STUDENT_ROLES[0].title);
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(3);

  const handleSubmit = (e) => {
    e.preventDefault();
    onStartInterview({
      role: selectedRole,
      difficulty,
      count: questionCount
    });
  };

  return (
    <div className="fade-in" style={{ maxWidth: "1000px", margin: "0 auto" }}>
      
      {/* Header Intro */}
      <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
        <div className="badge badge-indigo" style={{ marginBottom: "1rem" }}>
          <SparklesIcon size={14} />
          <span>Prompt Engineering Project &bull; Campus Interview Simulator</span>
        </div>
        <h1 style={{ fontSize: "2.5rem", fontWeight: "800", letterSpacing: "-0.03em", marginBottom: "0.75rem", lineHeight: 1.2 }}>
          AI-Powered Technical Mock Interview
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", maxWidth: "680px", margin: "0 auto", lineHeight: 1.6 }}>
          Practice technical interview questions powered by Google Gemini. Submit your answers to receive instant scoring across <strong>Technical Correctness</strong>, <strong>Conceptual Understanding</strong>, <strong>Clarity</strong>, and <strong>Completeness</strong> with adaptive next questions.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Step 1: Role Selection */}
        <div className="glass-card" style={{ padding: "1.75rem", marginBottom: "1.5rem" }}>
          <div style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <span className="badge badge-indigo">Step 1</span>
              <h2 style={{ fontSize: "1.25rem", fontWeight: "700" }}>Select Your Engineering Role</h2>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Choose the student developer track you are preparing to interview for.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "1.25rem"
          }}>
            {STUDENT_ROLES.map((role) => {
              const isSelected = selectedRole === role.title;
              return (
                <div
                  key={role.id}
                  onClick={() => setSelectedRole(role.title)}
                  style={{
                    background: isSelected ? "rgba(99, 102, 241, 0.12)" : "rgba(31, 41, 55, 0.4)",
                    border: isSelected ? "1.5px solid var(--accent-indigo)" : "1px solid var(--border-subtle)",
                    borderRadius: "0.85rem",
                    padding: "1.25rem",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    boxShadow: isSelected ? "0 0 16px rgba(99, 102, 241, 0.25)" : "none",
                    transform: isSelected ? "translateY(-2px)" : "none"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.6rem" }}>
                    <div style={{
                      color: isSelected ? "#818cf8" : "var(--text-muted)",
                      background: isSelected ? "rgba(99, 102, 241, 0.2)" : "rgba(255, 255, 255, 0.05)",
                      padding: "0.5rem",
                      borderRadius: "0.5rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}>
                      <RoleIcon type={role.icon} size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: "1.05rem", fontWeight: "700", color: isSelected ? "#ffffff" : "var(--text-main)" }}>
                        {role.title}
                      </h3>
                      <div style={{ fontSize: "0.72rem", color: "#818cf8", fontWeight: "600" }}>
                        {role.tagline}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", marginBottom: "0.85rem", lineHeight: 1.5, minHeight: "2.6rem" }}>
                    {role.description}
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {role.curriculum.map((topic, idx) => (
                      <span key={idx} style={{
                        fontSize: "0.7rem",
                        padding: "0.15rem 0.45rem",
                        borderRadius: "0.35rem",
                        background: "rgba(255, 255, 255, 0.06)",
                        color: "var(--text-dim)"
                      }}>
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Difficulty & Question Count */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "1.5rem",
          marginBottom: "2rem"
        }}>
          {/* Difficulty Level */}
          <div className="glass-card" style={{ padding: "1.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <span className="badge badge-indigo">Step 2</span>
              <h2 style={{ fontSize: "1.1rem", fontWeight: "700" }}>Difficulty Level</h2>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Calibrates initial question depth. The interview will adapt dynamically.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {DIFFICULTY_LEVELS.map(lvl => (
                <label
                  key={lvl.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.65rem",
                    background: difficulty === lvl.id ? "rgba(99, 102, 241, 0.15)" : "rgba(31, 41, 55, 0.35)",
                    border: difficulty === lvl.id ? "1px solid var(--accent-indigo)" : "1px solid var(--border-subtle)",
                    cursor: "pointer",
                    transition: "all 0.15s ease"
                  }}
                >
                  <input
                    type="radio"
                    name="difficulty"
                    value={lvl.id}
                    checked={difficulty === lvl.id}
                    onChange={() => setDifficulty(lvl.id)}
                    style={{ accentColor: "var(--accent-indigo)" }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>{lvl.label}</span>
                      <span className={`badge ${lvl.badge}`} style={{ fontSize: "0.65rem" }}>{lvl.id}</span>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                      {lvl.desc}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Session Length */}
          <div className="glass-card" style={{ padding: "1.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <span className="badge badge-indigo">Step 3</span>
              <h2 style={{ fontSize: "1.1rem", fontWeight: "700" }}>Questions Count</h2>
            </div>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
              Choose how many questions to practice in this interview session.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {QUESTION_LENGTHS.map(q => (
                <label
                  key={q.count}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.65rem",
                    background: questionCount === q.count ? "rgba(99, 102, 241, 0.15)" : "rgba(31, 41, 55, 0.35)",
                    border: questionCount === q.count ? "1px solid var(--accent-indigo)" : "1px solid var(--border-subtle)",
                    cursor: "pointer",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <input
                      type="radio"
                      name="questionCount"
                      value={q.count}
                      checked={questionCount === q.count}
                      onChange={() => setQuestionCount(q.count)}
                      style={{ accentColor: "var(--accent-indigo)" }}
                    />
                    <span style={{ fontWeight: "600", fontSize: "0.9rem" }}>{q.label}</span>
                  </div>
                  <span className="badge badge-indigo" style={{ fontSize: "0.7rem" }}>{q.estimate}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Start Interview CTA */}
        <div style={{ textAlign: "center" }}>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading}
            style={{
              fontSize: "1.1rem",
              padding: "0.85rem 2.5rem",
              minWidth: "280px"
            }}
          >
            {isLoading ? (
              <span className="pulse-glow">Formulating First Question...</span>
            ) : (
              <>
                <span>Begin Mock Interview</span>
                <ArrowRightIcon size={20} />
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
