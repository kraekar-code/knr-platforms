"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin/client";
import { ANALYSIS_CONCURRENCY } from "@/lib/admin/config";

const ERROR_PAUSE_MS = 5000;
const IDLE_PAUSE_MS = 3000;
const MAX_ERRORS_IN_A_ROW = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Drives the analysis queue from the browser: while analyses are pending, keeps a few "run next"
 * calls in flight and reports after each one. Stops when the queue is empty, when the page is
 * left, or after three failures in a row.
 */
export function useAnalysisRunner(hasPending: boolean, onProgress: () => void): { interrupted: string | null; resume: () => void } {
  const [interrupted, setInterrupted] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    if (!hasPending || interrupted) return;
    let active = true;
    let errors = 0;

    const worker = async () => {
      while (active) {
        const result = await adminFetch<{ processed: boolean; remaining: number }>("/api/admin/analyses/run-next", { method: "POST" });
        if (!active) return;
        if (!result.ok) {
          if (result.code === "unauthorized") return; // adminFetch is already leaving for the login page
          errors += 1;
          // Retrying cannot fix a missing key: stop at once and say which one.
          const hopeless = result.code === "analysis_not_configured";
          if (hopeless || errors >= MAX_ERRORS_IN_A_ROW) {
            active = false;
            setInterrupted(hopeless ? result.message : "L'analyse s'est interrompue.");
            return;
          }
          await sleep(ERROR_PAUSE_MS);
          continue;
        }
        errors = 0;
        onProgressRef.current();
        if (result.data.remaining === 0) return;
        // Nothing to claim but analyses still running elsewhere: wait for them rather than spin.
        if (!result.data.processed) await sleep(IDLE_PAUSE_MS);
      }
    };

    for (let i = 0; i < ANALYSIS_CONCURRENCY; i += 1) void worker();
    return () => {
      active = false;
    };
  }, [hasPending, interrupted, attempt]);

  const resume = useCallback(() => {
    setInterrupted(null);
    setAttempt((n) => n + 1);
  }, []);

  return { interrupted, resume };
}
