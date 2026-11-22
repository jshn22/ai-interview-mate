# AI-Powered Mock Interview Assistant (100% Google Gemini Driven)

A modern, full-stack, genuinely AI-driven technical mock interview platform built for students and early-career software developers. 

Every single aspect of this system—**dynamic question generation**, **4-pillar rubric answer evaluation**, **adaptive next-question formulation**, and **personalized preparation roadmaps**—is generated in real-time by the **Google Gemini API**. There are zero hardcoded question banks, zero fixed score tables, and zero static feedback templates.

---

## 1. Project Folder Structure

```
ai-interview-mate/
├── backend/
│   ├── .env.example              # Sample environment template
│   ├── .env                      # Environment variables (GEMINI_API_KEY, PORT)
│   ├── package.json              # Backend scripts & Express/CORS dependencies
│   ├── prompts.js                # Core Prompt Engineering templates for Gemini
│   ├── geminiService.js          # Pure Google Gemini REST API client & validation
│   ├── rolesCatalog.js           # Metadata for the 4 student developer roles
│   └── server.js                 # Express REST API endpoints & typed error handling
│
├── frontend/
│   ├── index.html                # Entry HTML with Google Fonts
│   ├── package.json              # React 19, Axios, Vite dependencies
│   ├── vite.config.js            # Vite config with /api proxy to localhost:5000
│   └── src/
│       ├── main.jsx              # React 19 root bootstrap
│       ├── App.jsx               # Session orchestrator & transcript manager
│       ├── index.css             # Responsive dark-slate CSS design system
│       └── components/
│           ├── Navbar.jsx            # Top navbar with stage breadcrumbs & API status
│           ├── ApiKeyAlert.jsx       # Alert banner displayed if API key is missing
│           ├── ApiKeyModal.jsx       # Modal to input & test Gemini API key
│           ├── RoleSelector.jsx      # Role (4 tracks) & Difficulty (Easy/Med/Hard)
│           ├── InterviewRoom.jsx     # Active interview room, timer & voice dictation
│           ├── FeedbackCard.jsx      # Instant Gemini score, rubric, mistakes & sample answer
│           ├── PerformanceReport.jsx # Final AI performance report & study roadmap
│           └── Icons.jsx             # Self-contained inline SVG icon library
│
└── README.md
```

---

## 2. Gemini API Integration & Workflow

```
[Student in Browser]
       │
       ▼
[React Frontend] (Validates non-empty input, starts timers, renders voice/text)
       │
       ▼ HTTP POST with candidate answer / context
[Node.js Backend] (Reads GEMINI_API_KEY from .env or x-gemini-api-key header)
       │
       ▼ Structured System Prompts (Strict JSON Schema)
[Google Gemini 1.5 Flash API]
       │
       ▼ Strict JSON Output (score /10, mistakes explanation, sample answer)
[Backend Validation] (Verifies JSON structure, handles rate-limits/network errors)
       │
       ▼ Clean Typed JSON Response
[Frontend Render] (Displays live score, rubric bars, adaptive next question)
```

If `GEMINI_API_KEY` is missing or invalid, the backend returns a typed `MISSING_API_KEY` or `INVALID_API_KEY` error, and the frontend displays a clear configuration banner with a direct key-testing modal.

---

## 3. All AI Prompts Used (`backend/prompts.js`)

### Prompt 1: Initial Question Generation
* **Role**: Principal Technical Hiring Manager
* **Goal**: Generate a technical interview question for a given role and difficulty.
* **Prompt**:
```text
You are a Principal Engineering Director and Senior Technical Interviewer conducting a technical campus/entry-level interview.

CANDIDATE CONTEXT:
- Target Job Role: "${role}"
- Calibrated Difficulty Level: "${difficulty}"

DIFFICULTY GUIDELINES:
- Easy: Focus on core syntax, fundamental definitions, common data structures, and foundational behavior in ${role}.
- Medium: Focus on practical application, component/service design patterns, state/I/O handling, lifecycle, and common debugging scenarios.
- Hard: Focus on internal runtime mechanics, memory management, concurrency/asynchronous bottlenecks, system trade-offs, and performance optimization.

TASK:
Dynamically formulate a realistic, high-impact technical interview question for this candidate.
Do NOT use trivia or yes/no questions. The question must require the candidate to explain HOW and WHY something works.

JSON RESPONSE SCHEMA:
{
  "question": "Full question prompt formulated for the candidate",
  "category": "Specific domain topic (e.g. Virtual DOM, Event Loop, GIL, REST Idempotency)",
  "difficulty": "${difficulty}",
  "expectedKeyPoints": ["Key point 1", "Key point 2"],
  "interviewerHint": "A helpful 1-sentence tip guiding the student on what top answers cover"
}
```

### Prompt 2: Answer Evaluation with Mistake Analysis
* **Goal**: Score the answer out of 10 across 4 rubric dimensions and explicitly break down technical mistakes.
* **Prompt**:
```text
You are an expert Technical Interview Evaluator analyzing a candidate's answer for the role of "${role}" (${difficulty} difficulty).

INTERVIEW QUESTION ASKED:
"${question}"

EXPECTED CORE CONCEPTS:
${JSON.stringify(expectedKeyPoints)}

CANDIDATE'S SUBMITTED ANSWER:
"${candidateAnswer}"

EVALUATION RUBRIC (Score each 1.0 to 10.0):
1. Technical Correctness: Is the technical information factually accurate and free of misconceptions?
2. Conceptual Understanding: Does the candidate explain WHY the technology operates this way, showing deep comprehension?
3. Clarity of Explanation: Is the response well-structured, coherent, and communicated with appropriate technical vocabulary?
4. Completeness: Did the candidate cover the critical mechanisms, trade-offs, or supply a concrete illustrative example?

CALCULATION OF OVERALL SCORE:
Compute the overall score strictly out of 10.0 as a balanced reflection of the 4 rubric dimensions.
- 8.5 to 10.0 = Outstanding / Senior-level mastery
- 7.0 to 8.4 = Strong / Good grasp with minor omissions
- 5.0 to 6.9 = Adequate / Superficial or missing key trade-offs
- Below 5.0 = Needs Improvement / Inaccurate, excessively brief, or fundamentally flawed

CONSTRAINTS:
1. Provide a rigorous, constructive, and highly educational evaluation.
2. If the candidate made factual errors or omitted key concepts, detail them in "explanationOfMistakes".
3. Provide an "improvedSampleAnswer" demonstrating ideal structure (Definition -> Internal Mechanics -> Real-world Example -> Trade-offs).

JSON RESPONSE SCHEMA:
{
  "score": 8.5,
  "rating": "Outstanding" | "Strong" | "Adequate" | "Needs Improvement",
  "rubricScores": {
    "technicalCorrectness": 8.5,
    "conceptualUnderstanding": 8.0,
    "clarity": 9.0,
    "completeness": 8.5
  },
  "strengths": ["Positive technical observation 1", "Positive observation 2"],
  "areasOfImprovement": ["Technical gap 1", "Actionable recommendation 2"],
  "explanationOfMistakes": "Detailed, constructive explanation identifying factual inaccuracies or missed concepts.",
  "improvedSampleAnswer": "A comprehensive, high-scoring model answer demonstrating clear mastery and structure."
}
```

### Prompt 3: Adaptive Next-Question Formulation
* **Goal**: Analyze previous performance and adaptively escalate or stabilize difficulty.
* **Prompt**:
```text
You are an Adaptive Technical Interview AI orchestrating a mock interview for "${role}" at base difficulty "${difficulty}".
Current Progress: Formulating Question ${questionIndex + 1} of ${totalQuestions}.

PREVIOUS TURN DATA:
- Previous Question: "${previousQuestion}"
- Candidate Answer: "${previousAnswer}"
- Score Awarded: ${previousScore} / 10.0
- Candidate Weaknesses: ${JSON.stringify(previousFeedback)}
- Missing Concepts / Mistakes: "${previousMistakes}"

ADAPTIVE BRANCHING RULES:
1. High Performance (Score >= 8.0):
   The candidate demonstrated strong mastery. INCREASE the conceptual depth. Ask about complex edge cases, architectural trade-offs, internal runtime optimizations, or concurrency/scaling challenges.
2. Moderate Performance (Score 5.0 to 7.9):
   The candidate has basic understanding but lacked depth. Formulate a complementary practical question in another core area of "${role}" testing real-world application.
3. Struggling Performance (Score < 5.0):
   The candidate struggled or made conceptual errors. DECREASE the difficulty. Ask a related, foundational question that tests basic underlying principles, giving them an opportunity to demonstrate fundamental competency.

JSON RESPONSE SCHEMA:
{
  "question": "The dynamically formulated adaptive interview question",
  "category": "Topic category",
  "calibratedDifficulty": "Easy" | "Medium" | "Hard",
  "expectedKeyPoints": ["Key point 1", "Key point 2"],
  "interviewerHint": "A constructive 1-sentence hint for the candidate",
  "adaptiveReasoning": "1-2 sentences explaining why this question was chosen based on the candidate's previous score and areas of improvement"
}
```

### Prompt 4: Final Session Report & Personalized Preparation Roadmap
* **Goal**: Analyze the entire session transcript to produce authentic recommendations.
* **Prompt**:
```text
You are a Principal Engineering Career Mentor and Lead Technical Assessor.
Conduct a comprehensive evaluation of a student candidate who completed a technical mock interview for "${role}" (${difficulty} level).

COMPLETE INTERVIEW SESSION TRANSCRIPT:
${JSON.stringify(sessionHistory, null, 2)}

TASK:
Analyze the candidate's performance across ALL questions, submitted answers, and evaluation scores.
Generate an authentic, deeply personalized performance assessment and learning plan tailored specifically to the patterns and mistakes observed in their answers.
Do NOT use generic boilerplate. Reference actual topics the student discussed or missed.

JSON RESPONSE SCHEMA:
{
  "overallScore": 8.2,
  "performanceRating": "Strong Candidate" | "Promising / Solid Basics" | "Developing Candidate" | "Needs Structured Preparation",
  "summaryAssessment": "3-4 sentences synthesizing the candidate's overall readiness, strengths, and areas needing development.",
  "strongestTechnicalAreas": ["Specific domain 1 where candidate was accurate", "Specific domain 2"],
  "weakTechnicalAreas": ["Specific domain 1 where candidate struggled or lacked depth", "Specific domain 2"],
  "conceptsNeedingRevision": ["Concrete concept 1 that was missed", "Concrete concept 2"],
  "personalizedRecommendations": [
    "Actionable step 1: specific documentation, architectural patterns, or deep-dives to study",
    "Actionable step 2: coding or debugging exercise recommended to reinforce weak concepts",
    "Actionable step 3: communication and response structuring strategy"
  ],
  "suggestedTopicsForPreparation": ["Topic 1", "Topic 2", "Topic 3"]
}
```

---

## 4. Setup and Execution Instructions

### Prerequisites
- Node.js 18+ installed on your machine
- A Google Gemini API Key ([Get one for free at Google AI Studio](https://aistudio.google.com/app/apikey))

### Step 1: Configure Backend Environment
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Open `.env` and set your Gemini API key:
   ```env
   PORT=5000
   GEMINI_API_KEY=AIzaSyYourActualGeminiApiKeyHere
   ```

### Step 2: Start the Backend Server
From the `backend/` directory:
```bash
node server.js
```
The server will start at `http://localhost:5000`. You will see:
```
AI-Powered Mock Interview Assistant server running on http://localhost:5000
Gemini API configured in env: true
```

### Step 3: Start the Frontend Application
In a separate terminal, navigate to `frontend/`:
```bash
cd frontend
npm run dev
```
Open your browser at **http://localhost:5173**.

> **Note**: You can also enter or test your Gemini API key directly in the web UI by clicking the **"Set Gemini Key"** / **"Gemini Ready"** button in the top navigation bar.

---

## 5. Five Detailed Test Cases

### Test Case 1: Initial Question Generation (Frontend Developer, Medium)
* **Input**: Role: `Frontend Developer`, Difficulty: `Medium`, Questions: `3`.
* **Action**: Click "Begin Mock Interview".
* **Expected Result**: 
  - Loading animation displayed with status *"Formulating Initial Question via Google Gemini..."*.
  - Gemini dynamically returns a question such as: *"Explain how the `useEffect` hook operates in React. How does the dependency array control its execution, and why is a cleanup function necessary when subscribing to browser events?"*
  - Expected key points and an interviewer hint are rendered.

### Test Case 2: Empty Answer Validation
* **Input**: An empty answer or spaces-only text submitted into the answer box.
* **Action**: Click "Submit to Gemini".
* **Expected Result**:
  - The client immediately halts submission with the validation message: *"Please enter an answer before submitting. Empty submissions cannot be evaluated by Gemini."*
  - No empty requests are sent to the backend.

### Test Case 3: High-Scoring Response with Escalating Adaptive Difficulty
* **Role**: Python Developer (Base: Easy).
* **Question**: List vs Tuple differences.
* **Candidate Answer**: *"A list is mutable, defined with square brackets, allowing in-place mutations like append() and pop(), having an overhead for dynamic resizing. In contrast, a tuple is immutable, defined with parentheses, has a fixed memory footprint, and can be used as a dictionary key if all its elements are hashable."*
* **Expected Result**:
  - Gemini awards a score $\ge 8.5/10$.
  - Feedback highlights specific strengths in memory efficiency and dictionary hashing.
  - Clicking **"Proceed to Next Question (Adaptive)"** triggers Gemini's adaptive prompt. Gemini detects high performance and elevates the next question into deeper CPython mechanics: e.g. *"Explain how Python handles memory allocation and the Global Interpreter Lock (GIL) when working with multi-threaded programs."*

### Test Case 4: Struggling Response with Stabilizing Adaptive Branching
* **Role**: Backend Developer (Difficulty: Hard).
* **Question**: Distributed caching and cache stampede prevention.
* **Candidate Answer**: *"We use redis to make things faster by keeping data in memory."*
* **Expected Result**:
  - Gemini awards a low score (e.g. $3.0/10$).
  - **Explanation of Mistakes**: Clearly lists that the candidate failed to explain Cache Stampede, lock mechanisms (Redlock), probabilistic early expiration (XFetch), or cache invalidation strategies.
  - **Improved Sample Answer**: Displays an ideal 4-part model answer.
  - Clicking **"Proceed to Next Question (Adaptive)"** causes Gemini to detect the struggling answer and formulate a foundational stabilizing question (e.g., explaining REST HTTP status codes or basic SQL joins) to give the student an opportunity to demonstrate baseline knowledge.

### Test Case 5: Cumulative Final Performance Report Generation
* **Action**: Complete all questions in a session.
* **Expected Result**:
  - Gemini ingests all 3 Q&As simultaneously.
  - Returns a personalized final report:
    - Overall score /10 and qualitative badge (*Strong Candidate*, *Developing Candidate*, etc.).
    - 4-pillar competency breakdown.
    - **Concepts Identified by Gemini That Need Revision** (e.g. *Database Indexing Trade-offs*, *React Closure Traps in Hooks*).
    - **Personalized Recommendations** tailored specifically to the errors made in this session.
    - Export options: Download formatted JSON or Print / Save as PDF.
