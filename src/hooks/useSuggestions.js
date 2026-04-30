"use client";
import { useCallback, useRef } from "react";
import { useSessionStore } from "@/store/sessionStore";
import { generateSuggestions } from "@/lib/groq";
import { buildSuggestionContext, fillPrompt } from "@/lib/prompts";
import { formatTime, uid } from "@/lib/utils";

export default function useSuggestions() {
  const generatingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (generatingRef.current) return;
    const state = useSessionStore.getState();
    const { settings, transcriptChunks } = state;

    if (transcriptChunks.length === 0) {
      state.setError("Record some audio first — no transcript yet.");
      return;
    }

    generatingRef.current = true;
    state.setGenerating(true);
    state.setError("");
    const batchId = uid();
    const batchStart = new Date();

    try {
      const context = buildSuggestionContext(transcriptChunks, settings.contextWindowChunks || 5);
      const systemPrompt = fillPrompt(settings.suggestionPrompt, { transcript_context: context });
      const suggestions = await generateSuggestions(systemPrompt, settings.groqApiKey);
      const normalized = (suggestions || []).slice(0, 3).map((s) => ({
        id: uid(),
        type: s.type || "TALKING_POINT",
        title: s.title || "",
        description: s.description || "",
        detailed_prompt: s.detailed_prompt || s.description || "",
      }));
      if (normalized.length === 0) throw new Error("Model returned no suggestions.");
      state.addSuggestionBatch({
        id: batchId,
        timestamp: formatTime(batchStart),
        createdAt: batchStart.toISOString(),
        batchNumber: state.suggestionBatches.length + 1,
        suggestions: normalized,
      });
    } catch (e) {
      state.setError(e.message || "Failed to generate suggestions.");
    } finally {
      state.setGenerating(false);
      generatingRef.current = false;
    }
  }, []);

  return { refresh };
}
