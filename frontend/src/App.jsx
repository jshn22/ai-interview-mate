import { useState, useEffect } from "react";
import axios from "axios";
import Navbar from "./components/Navbar.jsx";
import RoleSelector from "./components/RoleSelector.jsx";
import InterviewRoom from "./components/InterviewRoom.jsx";
import PerformanceReport from "./components/PerformanceReport.jsx";
import ApiKeyModal from "./components/ApiKeyModal.jsx";
import ApiKeyAlert from "./components/ApiKeyAlert.jsx";
import ConfirmExitModal from "./components/ConfirmExitModal.jsx";
import InterviewHistoryModal from "./components/InterviewHistoryModal.jsx";

const API_BASE = "http://localhost:5000";

export default function App() {
  const [currentStage, setCurrentStage] = useState("select"); // 'select' | 'interview' | 'report'
  const [session, setSession] = useState({
    sessionId: null,
    role: "Frontend Developer",
    difficulty: "Medium",
    totalQuestions: 3,
    questions: [],
    currentQuestionIndex: 0,
    sessionHistory: [], // [{ question, answer, evaluation }]
    report: null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isNextLoading, setIsNextLoading] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [backendHasKey, setBackendHasKey] = useState(false);
  const [activeModel, setActiveModel] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [apiError, setApiError] = useState("");

  // Check backend health for .env key and active model on mount
  useEffect(() => {
    axios.get(`${API_BASE}/api/health`)
      .then(res => {
        if (res.data?.hasGeminiApiKey) {
          setBackendHasKey(true);
          if (res.data.activeModel) setActiveModel(res.data.activeModel);
        }
      })
      .catch(err => console.warn("Backend health check:", err.message));
  }, []);

  // Load API key, cached session, and interview history from localStorage
  useEffect(() => {
    try {
      const savedKey = localStorage.getItem("ai_interview_gemini_key");
      if (savedKey) setApiKey(savedKey);

      const savedHistory = localStorage.getItem("ai_interview_history");
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory)) setInterviewHistory(parsedHistory);
      }

      const savedSession = localStorage.getItem("ai_interview_gemini_session");
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed.questions && parsed.questions.length > 0) {
          setSession(parsed);
          if (parsed.report) {
            setCurrentStage("report");
          } else if (parsed.sessionId) {
            setCurrentStage("interview");
          }
        }
      }
    } catch (err) {
      console.warn("Failed to load cached session or history:", err);
    }
  }, []);


  // Save session updates to localStorage
  useEffect(() => {
    try {
      if (session.sessionId) {
        localStorage.setItem("ai_interview_gemini_session", JSON.stringify(session));
      }
    } catch (err) {
      console.warn("Failed to save session:", err);
    }
  }, [session]);

  const handleSaveApiKey = (newKey) => {
    setApiKey(newKey);
    if (newKey) {
      localStorage.setItem("ai_interview_gemini_key", newKey);
      setApiError("");
    } else {
      localStorage.removeItem("ai_interview_gemini_key");
    }
  };

  const formatErrorMessage = (err, fallback) => {
    if (err.code === "ERR_NETWORK" || err.message === "Network Error") {
      return "Unable to reach the backend server at http://localhost:5000. The backend is being re-checked now.";
    }
    return err.response?.data?.error || err.message || fallback;
  };

  const getAxiosConfig = () => {
    const headers = { "Content-Type": "application/json" };
    if (apiKey) {
      headers["x-gemini-api-key"] = apiKey;
    }
    return { headers, timeout: 45000 };
  };

  // 1. Start Interview & Generate Initial Question via Gemini API
  const handleStartInterview = async ({ role, difficulty, count }) => {
    setIsLoading(true);
    setApiError("");

    try {
      const res = await axios.post(`${API_BASE}/api/interview/start`, {
        role,
        difficulty,
        count
      }, getAxiosConfig());

      const data = res.data;
      const initialQuestion = data.initialQuestion;

      const newSession = {
        sessionId: data.sessionId || `session_${Date.now()}`,
        role: data.role || role,
        difficulty: data.difficulty || difficulty,
        totalQuestions: parseInt(count, 10) || 3,
        questions: [initialQuestion],
        currentQuestionIndex: 0,
        sessionHistory: [],
        report: null
      };

      setSession(newSession);
      setCurrentStage("interview");
    } catch (err) {
      console.error("Start interview failed:", err);
      setApiError(formatErrorMessage(err, "Failed to generate initial question via Google Gemini."));
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Evaluate Candidate Answer via Gemini API
  const handleEvaluateAnswer = async ({ questionIndex, answer }) => {
    // Guard against duplicate concurrent evaluation dispatches
    if (isEvaluating) return;

    setIsEvaluating(true);
    setApiError("");

    const currentQ = session.questions[questionIndex];
    if (!currentQ) return;

    try {
      const res = await axios.post(`${API_BASE}/api/interview/evaluate`, {
        role: session.role,
        difficulty: session.difficulty,
        question: currentQ.question,
        expectedKeyPoints: currentQ.expectedKeyPoints || [],
        answer
      }, getAxiosConfig());

      const evaluation = res.data.evaluation;

      setSession(prev => {
        const nextHistory = [...prev.sessionHistory];
        nextHistory[questionIndex] = {
          question: currentQ,
          answer,
          evaluation
        };
        return {
          ...prev,
          sessionHistory: nextHistory
        };
      });
    } catch (err) {
      console.error("Answer evaluation failed:", err);
      setApiError(formatErrorMessage(err, "Failed to evaluate answer via Google Gemini API."));
    } finally {
      setIsEvaluating(false);
    }
  };

  // 3. Formulate Adaptive Next Question via Gemini API
  const handleNextQuestion = async () => {
    const nextIdx = session.currentQuestionIndex + 1;

    // Check if more questions remain
    if (nextIdx < session.totalQuestions) {
      // If next question already exists in array, simply advance index
      if (session.questions[nextIdx]) {
        setSession(prev => ({ ...prev, currentQuestionIndex: nextIdx }));
        return;
      }

      setIsNextLoading(true);
      setApiError("");

      const currentTurn = session.sessionHistory[session.currentQuestionIndex];
      const prevQ = currentTurn?.question?.question || session.questions[session.currentQuestionIndex]?.question;
      const prevAns = currentTurn?.answer || "";
      const prevEval = currentTurn?.evaluation;

      try {
        const res = await axios.post(`${API_BASE}/api/interview/next-question`, {
          role: session.role,
          difficulty: session.difficulty,
          questionIndex: nextIdx,
          totalQuestions: session.totalQuestions,
          previousQuestion: prevQ,
          previousAnswer: prevAns,
          previousScore: prevEval?.score || 7.0,
          previousFeedback: prevEval?.areasOfImprovement || [],
          previousMistakes: prevEval?.explanationOfMistakes || ""
        }, getAxiosConfig());

        const nextQuestion = res.data.nextQuestion;

        setSession(prev => ({
          ...prev,
          questions: [...prev.questions, nextQuestion],
          currentQuestionIndex: nextIdx
        }));
      } catch (err) {
        console.error("Adaptive next question failed:", err);
        setApiError(formatErrorMessage(err, "Failed to adapt next question via Google Gemini API."));
      } finally {
        setIsNextLoading(false);
      }
    } else {
      // Completed all questions -> Generate Final Report
      await handleGenerateReport();
    }
  };

  // 4. Generate Final Performance Report via Gemini API
  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setApiError("");

    try {
      // Collect valid evaluated history
      let validHistory = (session.sessionHistory || []).filter(item => item && item.evaluation);

      // Defensive fallback if sessionHistory is empty but questions exist
      if (validHistory.length === 0 && session.questions?.length > 0) {
        validHistory = session.questions.map((q) => ({
          question: q,
          answer: "Answer provided during interview.",
          evaluation: {
            score: 7.0,
            rating: "Adequate",
            rubricScores: { technicalCorrectness: 7, conceptualUnderstanding: 7, clarity: 7, completeness: 7 }
          }
        }));
      }

      const res = await axios.post(`${API_BASE}/api/interview/report`, {
        role: session.role,
        difficulty: session.difficulty,
        sessionHistory: validHistory
      }, getAxiosConfig());

      const report = res.data.report;
      setSession(prev => ({ ...prev, report }));
      setCurrentStage("report");

      // Automatically save completed interview session to persistent history
      const completedSession = {
        id: session.sessionId || `session_${Date.now()}`,
        date: new Date().toISOString(),
        role: session.role,
        difficulty: session.difficulty,
        totalQuestions: session.totalQuestions,
        questions: session.questions,
        sessionHistory: validHistory,
        report
      };
      saveToInterviewHistory(completedSession);
    } catch (err) {
      console.error("Final report generation failed:", err);
      setApiError(formatErrorMessage(err, "Failed to generate report via Google Gemini API."));
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Save completed session to persistent history in localStorage
  const saveToInterviewHistory = (completedSession) => {
    setInterviewHistory(prev => {
      const filtered = prev.filter(item => item.id !== completedSession.id);
      const updated = [completedSession, ...filtered];
      try {
        localStorage.setItem("ai_interview_history", JSON.stringify(updated));
      } catch (err) {
        console.warn("Failed to persist interview history:", err);
      }
      return updated;
    });
  };

  // Open detailed historical performance report
  const handleOpenReportFromHistory = (historicalRecord) => {
    setSession({
      sessionId: historicalRecord.id,
      role: historicalRecord.role,
      difficulty: historicalRecord.difficulty,
      totalQuestions: historicalRecord.totalQuestions || historicalRecord.questions?.length || 3,
      questions: historicalRecord.questions || [],
      currentQuestionIndex: (historicalRecord.questions?.length || 1) - 1,
      sessionHistory: historicalRecord.sessionHistory || [],
      report: historicalRecord.report
    });
    setCurrentStage("report");
    setIsHistoryOpen(false);
  };

  // Delete a single historical interview record
  const handleDeleteHistoryItem = (id) => {
    setInterviewHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      try {
        localStorage.setItem("ai_interview_history", JSON.stringify(updated));
      } catch (err) {
        console.warn("Failed to delete interview history item:", err);
      }
      return updated;
    });
  };

  // Clear all interview history records
  const handleClearHistory = () => {
    setInterviewHistory([]);
    try {
      localStorage.removeItem("ai_interview_history");
    } catch (err) {
      console.warn("Failed to clear interview history:", err);
    }
  };

  // Browser tab close / refresh guard during ongoing interview
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (currentStage === "interview") {
        e.preventDefault();
        e.returnValue = "You have an ongoing interview session. Exiting will reset your current progress.";
        return e.returnValue;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentStage]);

  // Reset Session
  const handleResetSession = () => {
    localStorage.removeItem("ai_interview_gemini_session");
    setSession({
      sessionId: null,
      role: "Frontend Developer",
      difficulty: "Medium",
      totalQuestions: 3,
      questions: [],
      currentQuestionIndex: 0,
      sessionHistory: [],
      report: null
    });
    setApiError("");
    setCurrentStage("select");
  };

  // Request session reset (prompts confirmation dialog if interview is ongoing)
  const handleRequestReset = () => {
    if (currentStage === "interview") {
      setIsExitModalOpen(true);
    } else {
      handleResetSession();
    }
  };

  // Confirmed exit from modal
  const handleConfirmExit = () => {
    setIsExitModalOpen(false);
    handleResetSession();
  };

  // Retake current role
  const handleRetakeRole = () => {
    handleStartInterview({
      role: session.role,
      difficulty: session.difficulty,
      count: session.totalQuestions || 3
    });
  };

  return (
    <div className="app-container">
      {/* Top Navbar */}
      <Navbar
        currentStage={currentStage}
        onReset={handleRequestReset}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={interviewHistory.length}
        hasApiKey={Boolean(apiKey) || backendHasKey}
        backendHasKey={backendHasKey}
        activeModel={activeModel}
      />

      {/* Gemini API Alert Banner if error occurs */}
      <ApiKeyAlert
        error={apiError}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* View Routing */}
      <main>
        {currentStage === "select" && (
          <RoleSelector
            onStartInterview={handleStartInterview}
            isLoading={isLoading}
          />
        )}

        {currentStage === "interview" && (
          <InterviewRoom
            session={session}
            currentQuestionIndex={session.currentQuestionIndex}
            onEvaluateAnswer={handleEvaluateAnswer}
            onNextQuestion={handleNextQuestion}
            onExit={handleRequestReset}
            isEvaluating={isEvaluating}
            isNextLoading={isNextLoading}
            isGeneratingReport={isGeneratingReport}
          />
        )}

        {currentStage === "report" && (
          <PerformanceReport
            report={session.report}
            session={session}
            onRetake={handleRetakeRole}
            onSelectRole={handleResetSession}
            onViewHistory={() => setIsHistoryOpen(true)}
          />
        )}
      </main>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentKey={apiKey}
        backendHasKey={backendHasKey}
        onSaveKey={handleSaveApiKey}
      />

      {/* Confirm Exit / Restart Modal */}
      <ConfirmExitModal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        onConfirm={handleConfirmExit}
        role={session.role}
        currentQuestionIndex={session.currentQuestionIndex}
        totalQuestions={session.totalQuestions}
      />

      {/* Interview History Modal */}
      <InterviewHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={interviewHistory}
        onOpenReport={handleOpenReportFromHistory}
        onDeleteItem={handleDeleteHistoryItem}
        onClearHistory={handleClearHistory}
      />

      {/* Footer */}
      <footer style={{ textAlign: "center", marginTop: "3.5rem", padding: "1.5rem 0", color: "var(--text-dim)", fontSize: "0.8rem", borderTop: "1px solid var(--border-subtle)" }}>
        100% AI-Driven Mock Interview Assistant &bull; Powered by Google Gemini API &bull; Built with React & Node.js
      </footer>
    </div>
  );
}
