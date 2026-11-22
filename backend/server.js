import http from "node:http";
import dns from "node:dns";
if (dns && dns.setDefaultResultOrder) {
  try {
    dns.setDefaultResultOrder("ipv4first");
  } catch (_) {}
}
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateInitialQuestion,
  evaluateAnswer,
  generateAdaptiveNextQuestion,
  generateFinalReport,
  testApiKey,
  getActiveModelInfo
} from "./geminiService.js";
import { STUDENT_ROLES_METADATA } from "./rolesCatalog.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env if present
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      if (!process.env[key]) {
        process.env[key] = value.trim();
      }
    }
  });
}

const PORT = process.env.PORT || 5000;

// Helper to send JSON responses
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-gemini-api-key, x-api-key"
  });
  res.end(JSON.stringify(data));
}

// Parse request body safely
function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk.toString();
      if (body.length > 2e6) { // 2MB limit
        req.destroy();
        reject(new Error("Request payload too large"));
      }
    });
    req.on("end", () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

// Extract API key from header or environment variable
function resolveApiKey(req) {
  const customKey = req.headers["x-gemini-api-key"] || req.headers["x-api-key"];
  if (customKey && typeof customKey === "string" && customKey.trim()) {
    return customKey.trim();
  }
  return (process.env.GEMINI_API_KEY || "").trim();
}

// HTTP Server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;
  const method = req.method;

  // Handle CORS preflight
  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-gemini-api-key, x-api-key",
      "Access-Control-Max-Age": "86400"
    });
    return res.end();
  }

  const apiKey = resolveApiKey(req);
  const modelInfo = getActiveModelInfo();

  try {
    // GET /api/health
    if (pathname === "/api/health" && method === "GET") {
      return sendJson(res, 200, {
        status: "ok",
        service: "AI-Powered Mock Interview Assistant (Google Gemini Driven)",
        hasGeminiApiKey: Boolean(apiKey),
        keySource: (apiKey && process.env.GEMINI_API_KEY) ? "env" : (apiKey ? "header" : "none"),
        activeModel: modelInfo.activeModel,
        apiVersion: modelInfo.apiVersion,
        supportedRoles: STUDENT_ROLES_METADATA.map(r => r.title),
        difficulties: ["Easy", "Medium", "Hard"]
      });
    }


    // GET /api/roles
    if (pathname === "/api/roles" && method === "GET") {
      return sendJson(res, 200, {
        success: true,
        roles: STUDENT_ROLES_METADATA
      });
    }

    // POST /api/config/check-key
    if (pathname === "/api/config/check-key" && method === "POST") {
      const body = await parseRequestBody(req);
      const testKey = (body.apiKey || apiKey || "").trim();
      if (!testKey) {
        return sendJson(res, 400, {
          success: false,
          error: "API key is required to test connection.",
          code: "MISSING_API_KEY"
        });
      }

      const testResult = await testApiKey(testKey);
      return sendJson(res, 200, {
        success: true,
        message: "Google Gemini API connection successful!",
        details: testResult
      });
    }

    // POST /api/interview/start - Dynamic Question Generation via Gemini
    if (pathname === "/api/interview/start" && method === "POST") {
      const body = await parseRequestBody(req);
      const { role = "Frontend Developer", difficulty = "Medium", count = 3 } = body;

      const initialQuestion = await generateInitialQuestion({
        role,
        difficulty,
        apiKey
      });

      return sendJson(res, 200, {
        success: true,
        sessionId: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        role,
        difficulty,
        totalQuestions: parseInt(count, 10) || 3,
        initialQuestion
      });
    }

    // POST /api/interview/evaluate - Answer Evaluation via Gemini
    if (pathname === "/api/interview/evaluate" && method === "POST") {
      const body = await parseRequestBody(req);
      const { role, difficulty, question, expectedKeyPoints, answer } = body;

      if (!answer || !answer.trim()) {
        return sendJson(res, 400, {
          success: false,
          error: "Please provide an answer. Blank submissions cannot be evaluated.",
          code: "EMPTY_ANSWER"
        });
      }

      if (!question) {
        return sendJson(res, 400, {
          success: false,
          error: "Interview question text is required for evaluation.",
          code: "MISSING_QUESTION"
        });
      }

      const evaluation = await evaluateAnswer({
        role: role || "Frontend Developer",
        difficulty: difficulty || "Medium",
        question,
        expectedKeyPoints: expectedKeyPoints || [],
        candidateAnswer: answer.trim(),
        apiKey
      });

      return sendJson(res, 200, {
        success: true,
        evaluation
      });
    }

    // POST /api/interview/next-question - Adaptive Question Generation via Gemini
    if (pathname === "/api/interview/next-question" && method === "POST") {
      const body = await parseRequestBody(req);
      const {
        role,
        difficulty,
        questionIndex = 1,
        totalQuestions = 3,
        previousQuestion,
        previousAnswer,
        previousScore = 7.0,
        previousFeedback = [],
        previousMistakes = ""
      } = body;

      if (!previousQuestion) {
        return sendJson(res, 400, {
          success: false,
          error: "Previous question context is required for adaptive formulation.",
          code: "MISSING_CONTEXT"
        });
      }

      const nextQuestion = await generateAdaptiveNextQuestion({
        role: role || "Frontend Developer",
        difficulty: difficulty || "Medium",
        questionIndex: parseInt(questionIndex, 10) || 1,
        totalQuestions: parseInt(totalQuestions, 10) || 3,
        previousQuestion,
        previousAnswer: previousAnswer || "",
        previousScore: parseFloat(previousScore) || 7.0,
        previousFeedback: Array.isArray(previousFeedback) ? previousFeedback : [],
        previousMistakes: previousMistakes || "",
        apiKey
      });

      return sendJson(res, 200, {
        success: true,
        nextQuestion
      });
    }

    // POST /api/interview/report - Personalized AI Recommendations & Final Report via Gemini
    if (pathname === "/api/interview/report" && method === "POST") {
      const body = await parseRequestBody(req);
      const { role, difficulty, sessionHistory } = body;

      if (!sessionHistory || !Array.isArray(sessionHistory) || sessionHistory.length === 0) {
        return sendJson(res, 400, {
          success: false,
          error: "Interview session transcript is required to generate the final report.",
          code: "EMPTY_TRANSCRIPT"
        });
      }

      const report = await generateFinalReport({
        role: role || "Frontend Developer",
        difficulty: difficulty || "Medium",
        sessionHistory,
        apiKey
      });

      return sendJson(res, 200, {
        success: true,
        report
      });
    }

    // 404 Route Not Found
    return sendJson(res, 404, {
      success: false,
      error: `Endpoint not found: ${pathname}`,
      code: "ROUTE_NOT_FOUND"
    });

  } catch (err) {
    console.error("API error executing Gemini request:", err.message);
    const statusCode = err.statusCode || 500;
    return sendJson(res, statusCode, {
      success: false,
      error: err.message,
      code: err.code || "INTERNAL_SERVER_ERROR"
    });
  }
});

server.listen(PORT, () => {
  console.log(`AI-Powered Mock Interview Assistant server running on http://localhost:${PORT}`);
  console.log(`Gemini API configured in env: ${Boolean(process.env.GEMINI_API_KEY)}`);
  console.log(`Health check available at http://localhost:${PORT}/api/health`);
});
