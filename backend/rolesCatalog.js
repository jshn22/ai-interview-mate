/**
 * rolesCatalog.js - Supported Student Developer Roles and Descriptions
 */

export const STUDENT_ROLES_METADATA = [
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
