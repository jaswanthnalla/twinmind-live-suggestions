"use client";
import { useCallback } from "react";
import { useSessionStore } from "@/store/sessionStore";
import { streamChat } from "@/lib/groq";
import { fillPrompt } from "@/lib/prompts";
import { joinChunks, uid, formatTime } from "@/lib/utils";

function buildFullTranscript(chunks, detailContextChunks = 0) {
  if (!chunks.length) return "(no transcript yet)";
  const slice = detailContextChunks && detailContextChunks > 0 ? chunks.slice(-detailContextChunks) : chunks;
  return slice.map((c) => `[${c.timestamp}] ${c.text}`).join("\n");
}

function formatChatHistory(messages, limit = 8) {
  const trimmed = messages.slice(-limit);
  return trimmed.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n");
}

export default function useChat() {
  const sendDirectMessage = useCallback(async (userText) => {
    const state = useSessionStore.getState();
    const { settings, transcriptChunks, chatMessages } = state;
    const userMsg = {
      id: uid(),
      role: "user",
      content: userText,
      timestamp: formatTime(),
      createdAt: new Date().toISOString(),
    };
    state.addChatMessage(userMsg);

    const assistantId = uid();
    state.addChatMessage({
      id: assistantId,
      role: "assistant",
      content: "",
      streaming: true,
      timestamp: formatTime(),
      createdAt: new Date().toISOString(),
    });

    const fullTranscript = buildFullTranscript(transcriptChunks);
    const chatHistory = formatChatHistory([...chatMessages, userMsg]);
    const system = fillPrompt(settings.chatPrompt, {
      full_transcript: fullTranscript,
      chat_history: chatHistory,
    });

    try {
      let acc = "";
      for await (const token of streamChat(
        [
          { role: "system", content: system },
          { role: "user", content: userText },
        ],
        settings.groqApiKey
      )) {
        acc += token;
        state.updateChatMessage(assistantId, { content: acc });
      }
      state.updateChatMessage(assistantId, { streaming: false });
    } catch (e) {
      state.updateChatMessage(assistantId, { streaming: false, content: `Error: ${e.message}` });
    }
  }, []);

  const sendSuggestionClick = useCallback(async (suggestion) => {
    const state = useSessionStore.getState();
    const { settings, transcriptChunks } = state;
    const userMsg = {
      id: uid(),
      role: "user",
      content: suggestion.title,
      triggeredBy: { type: suggestion.type, title: suggestion.title },
      timestamp: formatTime(),
      createdAt: new Date().toISOString(),
    };
    state.addChatMessage(userMsg);

    const assistantId = uid();
    state.addChatMessage({
      id: assistantId,
      role: "assistant",
      content: "",
      streaming: true,
      timestamp: formatTime(),
      createdAt: new Date().toISOString(),
    });

    const fullTranscript = buildFullTranscript(transcriptChunks, settings.detailContextChunks);
    const system = fillPrompt(settings.detailPrompt, {
      full_transcript: fullTranscript,
      suggestion_type: suggestion.type,
      suggestion_title: suggestion.title,
      suggestion_description: suggestion.description,
      detailed_prompt: suggestion.detailed_prompt || suggestion.description,
    });

    try {
      let acc = "";
      for await (const token of streamChat(
        [
          { role: "system", content: system },
          { role: "user", content: `Give me the detailed answer for: ${suggestion.title}` },
        ],
        settings.groqApiKey
      )) {
        acc += token;
        state.updateChatMessage(assistantId, { content: acc });
      }
      state.updateChatMessage(assistantId, { streaming: false });
    } catch (e) {
      state.updateChatMessage(assistantId, { streaming: false, content: `Error: ${e.message}` });
    }
  }, []);

  return { sendDirectMessage, sendSuggestionClick };
}
