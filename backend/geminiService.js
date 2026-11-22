/**
 * geminiService.js - Pure Google Gemini API Integration Service
 * Features dynamic model auto-discovery and automatic version fallback to prevent 404 errors.
 */

import { PROMPTS } from "./prompts.js";

import dns from "node:dns";
if (dns && dns.setDefaultResultOrder) {
  try {
    dns.setDefaultResultOrder("ipv4first");
  } catch (_) {}
}

// Cached working model details
let cachedModel = "gemini-3.5-flash-lite";
let cachedApiVersion = "v1beta";

// Modern, active candidate models supported by Google AI Studio
const CANDIDATE_MODELS = [
  { model: "gemini-3.5-flash-lite", version: "v1beta" },
  { model: "gemini-flash-lite-latest", version: "v1beta" },
  { model: "gemini-3.5-flash", version: "v1beta" },
  { model: "gemini-flash-latest", version: "v1beta" },
  { model: "gemini-3.8-flash", version: "v1beta" },
  { model: "gemini-3.6-flash", version: "v1beta" },
  { model: "gemini-3.7-flash", version: "v1beta" },
  { model: "gemini-2.5-pro", version: "v1beta" },
  { model: "gemini-pro-latest", version: "v1beta" },
  { model: "gemini-1.5-flash", version: "v1" }
];

/**
 * Dynamically discover models supported by the API key via ListModels
 */
async function discoverModelsFromApi(apiKey) {
  for (const ver of ["v1beta", "v1"]) {
    try {
      const listUrl = `https://generativelanguage.googleapis.com/${ver}/models?key=${apiKey}`;
      const res = await fetch(listUrl, {
        headers: { "x-goog-api-key": apiKey }
      });
      if (res.ok) {
        const data = await res.json();
        const models = (data.models || []).filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
        );

        if (models.length > 0) {
          // Check for best modern preferred models, avoiding deprecated ones
          const preferences = [
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-3.8-flash",
            "gemini-3.6-flash",
            "gemini-3.7-flash",
            "gemini-flash-latest",
            "gemini-flash-lite-latest",
            "gemini-2.5-pro",
            "gemini-pro-latest"
          ];

          for (const pref of preferences) {
            const found = models.find(m => m.name === `models/${pref}` || m.name.endsWith(`/${pref}`));
            if (found) {
              const modelName = found.name.replace(/^models\//, "");
              return { model: modelName, version: ver, allModels: models.map(m => m.name) };
            }
          }

          // If no specific match, filter out deprecated 2.5/2.0/1.5 models if newer ones exist
          const modernGemini = models.find(m => m.name.includes("3.") || m.name.includes("flash-latest") || m.name.includes("flash-lite"));
          const selected = modernGemini || models[0];
          const modelName = selected.name.replace(/^models\//, "");
          return { model: modelName, version: ver, allModels: models.map(m => m.name) };
        }
      }
    } catch (err) {
      console.warn(`[GeminiService] ListModels attempt failed on ${ver}:`, err.message);
    }
  }
  return null;
}

/**
 * Execute request to Google Gemini REST API with candidate auto-fallback
 */
async function callGeminiApi(prompt, apiKey) {
  const resolvedKey = (apiKey || process.env.GEMINI_API_KEY || "").trim();

  if (!resolvedKey) {
    const error = new Error("Google Gemini API key is missing. Please configure GEMINI_API_KEY in backend/.env or enter it via the application settings.");
    error.code = "MISSING_API_KEY";
    error.statusCode = 400;
    throw error;
  }

  // 1. If we don't have a cached model yet, attempt discovery
  if (!cachedModel || !cachedApiVersion) {
    const discovered = await discoverModelsFromApi(resolvedKey);
    if (discovered) {
      cachedModel = discovered.model;
      cachedApiVersion = discovered.version;
      console.log(`[GeminiService] Discovered working model: ${cachedModel} (${cachedApiVersion})`);
    }
  }

  // Build target list of (version, model) to attempt
  const attempts = [];
  if (cachedModel && cachedApiVersion) {
    attempts.push({ model: cachedModel, version: cachedApiVersion });
  }
  for (const cand of CANDIDATE_MODELS) {
    if (!attempts.some(a => a.model === cand.model && a.version === cand.version)) {
      attempts.push(cand);
    }
  }

  let lastError = null;

  for (const { model, version } of attempts) {
    const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${resolvedKey}`;

    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": resolvedKey
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.35,
            topP: 0.95,
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(12000)
      });
    } catch (networkErr) {
      if (networkErr.name === "TimeoutError" || networkErr.name === "AbortError") {
        console.warn(`[GeminiService] Model ${model} timed out after 12s. Attempting next candidate...`);
        lastError = new Error(`Model ${model} timed out on ${version}`);
        lastError.statusCode = 504;
        continue;
      }
      const error = new Error(`Network failure connecting to Google Gemini API: ${networkErr.message}`);
      error.code = "NETWORK_ERROR";
      error.statusCode = 502;
      throw error;
    }

    // If 404 (model not found/deprecated) or 503 (temporary high demand spike), try next candidate
    if (response.status === 404 || response.status === 503) {
      const errText = await response.text();
      console.warn(`[GeminiService] Model ${model} on ${version} returned ${response.status}: ${errText.substring(0, 150)}... Attempting next candidate...`);
      lastError = new Error(`Gemini API Error (${response.status}): ${errText}`);
      lastError.statusCode = response.status;
      lastError.code = response.status === 404 ? "MODEL_NOT_FOUND" : "MODEL_UNAVAILABLE";
      continue;
    }

    if (!response.ok) {
      let errorDetail = "";
      try {
        const errJson = await response.json();
        errorDetail = errJson.error?.message || JSON.stringify(errJson);
      } catch (_) {
        errorDetail = await response.text();
      }

      const error = new Error(`Gemini API Error (${response.status}): ${errorDetail}`);
      error.statusCode = response.status;
      if (response.status === 400 || response.status === 403) {
        error.code = "INVALID_API_KEY";
      } else if (response.status === 429) {
        error.code = "RATE_LIMITED";
      } else {
        error.code = "GEMINI_API_ERROR";
      }
      throw error;
    }

    // Success! Cache this working model & version
    cachedModel = model;
    cachedApiVersion = version;

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      const error = new Error("Gemini returned an empty response. The model may have filtered the content.");
      error.code = "EMPTY_AI_RESPONSE";
      error.statusCode = 502;
      throw error;
    }

    // Parse JSON output safely
    let cleanJsonText = rawText.trim();
    if (cleanJsonText.startsWith("```json")) {
      cleanJsonText = cleanJsonText.replace(/^```json\s*/, "").replace(/```$/, "").trim();
    } else if (cleanJsonText.startsWith("```")) {
      cleanJsonText = cleanJsonText.replace(/^```\s*/, "").replace(/```$/, "").trim();
    }

    try {
      return JSON.parse(cleanJsonText);
    } catch (parseErr) {
      console.error("Failed to parse Gemini JSON output:", rawText);
      const error = new Error(`Invalid JSON generated by Gemini: ${parseErr.message}`);
      error.code = "AI_RESPONSE_INVALID";
      error.statusCode = 502;
      throw error;
    }
  }

  // If all attempts failed with 404 or other errors
  throw lastError || new Error("All candidate Gemini models were unavailable for this API key.");
}

/**
 * 1. AI-Powered Question Generation
 */
export async function generateInitialQuestion({ role, difficulty = "Medium", apiKey }) {
  const prompt = PROMPTS.generateQuestion({ role, difficulty });
  const result = await callGeminiApi(prompt, apiKey);

  if (!result.question) {
    throw new Error("Gemini failed to formulate a valid question prompt.");
  }

  return {
    id: `q-1`,
    question: result.question,
    category: result.category || "Core Competency",
    difficulty: result.difficulty || difficulty,
    expectedKeyPoints: Array.isArray(result.expectedKeyPoints) ? result.expectedKeyPoints : [],
    interviewerHint: result.interviewerHint || "Explain core concepts, runtime mechanics, and trade-offs."
  };
}

/**
 * 2. AI-Powered Answer Evaluation
 */
export async function evaluateAnswer({ role, difficulty = "Medium", question, expectedKeyPoints = [], candidateAnswer, apiKey }) {
  if (!candidateAnswer || !candidateAnswer.trim()) {
    const error = new Error("Candidate answer cannot be empty.");
    error.code = "EMPTY_ANSWER";
    error.statusCode = 400;
    throw error;
  }

  const prompt = PROMPTS.evaluateAnswer({
    role,
    difficulty,
    question,
    expectedKeyPoints,
    candidateAnswer: candidateAnswer.trim()
  });

  const evalResult = await callGeminiApi(prompt, apiKey);

  const score = typeof evalResult.score === "number" ? Math.round(evalResult.score * 10) / 10 : 6.0;
  const rubricScores = evalResult.rubricScores || {
    technicalCorrectness: score,
    conceptualUnderstanding: score,
    clarity: score,
    completeness: score
  };

  return {
    score,
    rating: evalResult.rating || (score >= 8.5 ? "Outstanding" : score >= 7.0 ? "Strong" : score >= 5.0 ? "Adequate" : "Needs Improvement"),
    rubricScores,
    dimensionalScores: {
      technicalAccuracy: rubricScores.technicalCorrectness,
      clarity: rubricScores.clarity,
      completeness: rubricScores.completeness,
      structure: rubricScores.conceptualUnderstanding
    },
    strengths: Array.isArray(evalResult.strengths) ? evalResult.strengths : ["Covered relevant aspects of the question."],
    areasOfImprovement: Array.isArray(evalResult.areasOfImprovement) ? evalResult.areasOfImprovement : ["Deepen architectural trade-off discussion."],
    explanationOfMistakes: evalResult.explanationOfMistakes || "No severe conceptual errors identified, but depth could be expanded.",
    improvedSampleAnswer: evalResult.improvedSampleAnswer || "Sample answer generation was incomplete."
  };
}

/**
 * 3. AI-Powered Adaptive Next-Question Generation
 */
export async function generateAdaptiveNextQuestion({
  role,
  difficulty = "Medium",
  questionIndex = 1,
  totalQuestions = 3,
  previousQuestion,
  previousAnswer,
  previousScore = 7.0,
  previousFeedback = [],
  previousMistakes = "",
  apiKey
}) {
  const prompt = PROMPTS.adaptiveNextQuestion({
    role,
    difficulty,
    questionIndex,
    totalQuestions,
    previousQuestion,
    previousAnswer,
    previousScore,
    previousFeedback,
    previousMistakes
  });

  const nextQ = await callGeminiApi(prompt, apiKey);

  if (!nextQ.question) {
    throw new Error("Gemini failed to dynamically formulate the adaptive question.");
  }

  return {
    id: `q-${questionIndex + 1}`,
    question: nextQ.question,
    category: nextQ.category || "Adaptive Technical Evaluation",
    calibratedDifficulty: nextQ.calibratedDifficulty || difficulty,
    expectedKeyPoints: Array.isArray(nextQ.expectedKeyPoints) ? nextQ.expectedKeyPoints : [],
    interviewerHint: nextQ.interviewerHint || "Address core mechanisms and edge cases thoroughly.",
    adaptiveReasoning: nextQ.adaptiveReasoning || "Adaptive question formulated based on previous response."
  };
}

/**
 * 4. AI-Powered Personalized Recommendations & Final Report
 */
export async function generateFinalReport({ role, difficulty = "Medium", sessionHistory = [], apiKey }) {
  if (!sessionHistory || sessionHistory.length === 0) {
    const error = new Error("Cannot generate final report: session history is empty.");
    error.code = "EMPTY_SESSION";
    error.statusCode = 400;
    throw error;
  }

  const prompt = PROMPTS.finalReport({
    role,
    difficulty,
    sessionHistory
  });

  const report = await callGeminiApi(prompt, apiKey);

  const count = sessionHistory.length;
  const dimensionalSums = sessionHistory.reduce((acc, item) => {
    const r = item.evaluation?.rubricScores || {
      technicalCorrectness: item.evaluation?.score || 6,
      conceptualUnderstanding: item.evaluation?.score || 6,
      clarity: item.evaluation?.score || 6,
      completeness: item.evaluation?.score || 6
    };
    acc.technicalAccuracy += r.technicalCorrectness || 6;
    acc.clarity += r.clarity || 6;
    acc.completeness += r.completeness || 6;
    acc.structure += r.conceptualUnderstanding || 6;
    return acc;
  }, { technicalAccuracy: 0, clarity: 0, completeness: 0, structure: 0 });

  const dimensionalAverages = {
    technicalAccuracy: Math.round((dimensionalSums.technicalAccuracy / count) * 10) / 10,
    clarity: Math.round((dimensionalSums.clarity / count) * 10) / 10,
    completeness: Math.round((dimensionalSums.completeness / count) * 10) / 10,
    structure: Math.round((dimensionalSums.structure / count) * 10) / 10
  };

  const overallScore = typeof report.overallScore === "number"
    ? Math.round(report.overallScore * 10) / 10
    : Math.round(((dimensionalAverages.technicalAccuracy + dimensionalAverages.clarity + dimensionalAverages.completeness + dimensionalAverages.structure) / 4) * 10) / 10;

  let badgeColor = "blue";
  if (overallScore >= 8.5) badgeColor = "emerald";
  else if (overallScore >= 7.0) badgeColor = "blue";
  else if (overallScore >= 5.0) badgeColor = "amber";
  else badgeColor = "rose";

  return {
    overallScore,
    performanceBadge: report.performanceRating || (overallScore >= 8.5 ? "Strong Candidate" : overallScore >= 7.0 ? "Solid Basics / Promising" : "Developing Candidate"),
    badgeColor,
    summaryAssessment: report.summaryAssessment || "Comprehensive assessment completed based on all evaluated responses.",
    totalQuestions: count,
    dimensionalAverages,
    strongestTechnicalAreas: Array.isArray(report.strongestTechnicalAreas) ? report.strongestTechnicalAreas : [],
    weakTechnicalAreas: Array.isArray(report.weakTechnicalAreas) ? report.weakTechnicalAreas : [],
    conceptsNeedingRevision: Array.isArray(report.conceptsNeedingRevision) ? report.conceptsNeedingRevision : [],
    personalizedRecommendations: Array.isArray(report.personalizedRecommendations) ? report.personalizedRecommendations : [],
    suggestedTopicsForPreparation: Array.isArray(report.suggestedTopicsForPreparation) ? report.suggestedTopicsForPreparation : []
  };
}

/**
 * 5. Test Key and Model Discovery
 */
export async function testApiKey(apiKey) {
  const resolvedKey = (apiKey || process.env.GEMINI_API_KEY || "").trim();
  const testPrompt = `Respond with valid JSON: {"status": "ok", "message": "Gemini connection active"}`;
  const result = await callGeminiApi(testPrompt, resolvedKey);
  return {
    ...result,
    activeModel: cachedModel,
    apiVersion: cachedApiVersion
  };
}

/**
 * Return current model info
 */
export function getActiveModelInfo() {
  return {
    activeModel: cachedModel || "gemini-1.5-flash-latest",
    apiVersion: cachedApiVersion || "v1beta"
  };
}
