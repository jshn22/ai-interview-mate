/**
 * Resolved backend API base URL.
 * Uses VITE_API_URL in production builds (Vercel) and falls back to localhost in development.
 */
export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
