import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useSpeechRecognition - Production-grade React hook for Web Speech API
 * 
 * Features:
 * 1. Duplicate Prevention: Distinguishes isFinal chunks from interim results.
 * 2. Pause Resilience: Keeps listening through natural candidate pauses with a debounced keep-alive restart.
 * 3. Live Interim Preview: Real-time feedback before committing text to the candidate answer.
 * 4. Error & Permission Handling: Clear, actionable error messages for not-allowed, audio-capture, and network.
 * 5. Resource Cleanup: Full teardown on unmount or question progression.
 */
export function useSpeechRecognition({ onFinalTranscript, lang = "en-US" } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(true);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);

  const recognitionRef = useRef(null);
  const userWantsToListenRef = useRef(false);
  const restartTimerRef = useRef(null);
  const retryCountRef = useRef(0);
  const onFinalCallbackRef = useRef(onFinalTranscript);

  // Keep callback ref fresh without triggering re-effects
  useEffect(() => {
    onFinalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  // Check browser support on mount
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  // Cleanup helper
  const cleanUpRecognition = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (_) {}
      recognitionRef.current = null;
    }
  }, []);

  // Initialize and start recognition
  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      setError("Speech recognition is not supported in this browser. Please use Chrome, Edge, Brave, or Safari.");
      return;
    }

    // Set user intent flag to true
    userWantsToListenRef.current = true;
    setError(null);
    setIsPermissionDenied(false);
    setInterimTranscript("");
    retryCountRef.current = 0;

    cleanUpRecognition();

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
        retryCountRef.current = 0;
      };

      recognition.onresult = (event) => {
        let currentInterim = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcriptChunk = result[0]?.transcript || "";

          if (result.isFinal) {
            const trimmed = transcriptChunk.trim();
            if (trimmed && onFinalCallbackRef.current) {
              onFinalCallbackRef.current(trimmed);
            }
          } else {
            currentInterim += transcriptChunk;
          }
        }

        setInterimTranscript(currentInterim.trim());
      };

      recognition.onerror = (event) => {
        const errType = event.error;

        if (errType === "no-speech") {
          // Normal pause during thought formulation: keep listening
          return;
        }

        if (errType === "not-allowed" || errType === "service-not-allowed") {
          userWantsToListenRef.current = false;
          setIsListening(false);
          setIsPermissionDenied(true);
          setError("Microphone permission was denied. Please allow microphone access in your browser address bar.");
          return;
        }

        if (errType === "audio-capture") {
          userWantsToListenRef.current = false;
          setIsListening(false);
          setError("No microphone was detected. Please check your system audio settings.");
          return;
        }

        if (errType === "network") {
          setError("Network glitch in speech recognition. Re-establishing connection...");
          return;
        }

        if (errType === "aborted") {
          // Expected when stopped manually
          return;
        }

        console.warn("[SpeechRecognition] Warning:", errType);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");

        // Auto-reconnect if candidate paused and still intends to speak
        if (userWantsToListenRef.current) {
          if (retryCountRef.current < 25) {
            retryCountRef.current += 1;
            restartTimerRef.current = setTimeout(() => {
              if (userWantsToListenRef.current && recognitionRef.current) {
                try {
                  recognitionRef.current.start();
                } catch (startErr) {
                  // If already started or transitioning, ignore
                  if (startErr.name !== "InvalidStateError") {
                    console.warn("[SpeechRecognition] Restart warning:", startErr.message);
                  }
                }
              }
            }, 180);
          } else {
            // Reached max retries after prolonged silence: stop cleanly
            userWantsToListenRef.current = false;
            setIsListening(false);
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error("[SpeechRecognition] Start exception:", err);
      userWantsToListenRef.current = false;
      setIsListening(false);
      setError(`Failed to activate microphone: ${err.message}`);
    }
  }, [cleanUpRecognition, lang]);

  // Stop listening explicitly by user
  const stopListening = useCallback(() => {
    userWantsToListenRef.current = false;
    setIsListening(false);
    setInterimTranscript("");
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
  }, []);

  // Reset helper
  const resetTranscript = useCallback(() => {
    setInterimTranscript("");
    setError(null);
  }, []);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      userWantsToListenRef.current = false;
      cleanUpRecognition();
    };
  }, [cleanUpRecognition]);

  return {
    isListening,
    interimTranscript,
    error,
    isSupported,
    isPermissionDenied,
    startListening,
    stopListening,
    resetTranscript
  };
}
