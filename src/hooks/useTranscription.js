"use client";
import { useCallback, useRef } from "react";
import { useSessionStore } from "@/store/sessionStore";
import { transcribeAudio } from "@/lib/groq";
import { formatTime, uid } from "@/lib/utils";

export default function useTranscription() {
  const inFlightRef = useRef(0);

  const ingestBlob = useCallback(async (blob) => {
    const state = useSessionStore.getState();
    const { settings, transcriptChunks } = state;
    if (!blob || blob.size < 1000) {
      // tiny blob, likely silence — skip
      return null;
    }
    inFlightRef.current += 1;
    state.setTranscribing(true);
    try {
      const lastChunk = transcriptChunks[transcriptChunks.length - 1];
      const promptContext = lastChunk ? lastChunk.text : "";
      const text = await transcribeAudio(blob, settings.groqApiKey, {
        language: settings.whisperLanguage || "en",
        prompt: promptContext,
      });
      if (text && text.trim()) {
        const chunk = {
          id: uid(),
          text: text.trim(),
          timestamp: formatTime(),
          createdAt: new Date().toISOString(),
        };
        state.addTranscriptChunk(chunk);
        return chunk;
      }
      return null;
    } catch (e) {
      state.setError(e.message || "Transcription failed.");
      return null;
    } finally {
      inFlightRef.current -= 1;
      if (inFlightRef.current <= 0) state.setTranscribing(false);
    }
  }, []);

  return { ingestBlob };
}
