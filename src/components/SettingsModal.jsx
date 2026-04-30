"use client";
import { useEffect, useState } from "react";
import { useSessionStore } from "@/store/sessionStore";

export default function SettingsModal({ open, onClose }) {
  const settings = useSessionStore((s) => s.settings);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const resetSettings = useSessionStore((s) => s.resetSettings);
  const [draft, setDraft] = useState(settings);
  const [showKey, setShowKey] = useState(false);
  const [tab, setTab] = useState("general");

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  if (!open) return null;

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  const save = () => {
    updateSettings(draft);
    onClose();
  };

  const reset = () => {
    resetSettings();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h2 className="text-base font-semibold text-gray-900">Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <div className="flex border-b border-gray-200 bg-gray-50 px-2">
          {[
            ["general", "General"],
            ["suggestion", "Suggestion Prompt"],
            ["detail", "Detail Prompt"],
            ["chat", "Chat Prompt"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2 text-sm ${
                tab === k ? "border-b-2 border-blue-600 text-blue-700 font-medium" : "text-gray-600 hover:text-gray-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === "general" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Groq API Key (optional)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type={showKey ? "text" : "password"}
                    value={draft.groqApiKey}
                    onChange={(e) => set("groqApiKey", e.target.value)}
                    placeholder="Leave empty to use the demo server key"
                    className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    {showKey ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Leave empty to use the demo&apos;s built-in server key. Or paste your own from{" "}
                  <a href="https://console.groq.com" target="_blank" rel="noreferrer" className="text-blue-600 underline">console.groq.com</a>{" "}
                  — when set, requests go directly from your browser to Groq.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Context Window (chunks)</label>
                  <input
                    type="number"
                    min="1" max="40"
                    value={draft.contextWindowChunks}
                    onChange={(e) => set("contextWindowChunks", parseInt(e.target.value || "5", 10))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-gray-500">Recent chunks sent to the suggestion model.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Detail Context (chunks)</label>
                  <input
                    type="number"
                    min="0" max="200"
                    value={draft.detailContextChunks}
                    onChange={(e) => set("detailContextChunks", parseInt(e.target.value || "0", 10))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-gray-500">0 = full transcript on suggestion click.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Chunk Seconds</label>
                  <input
                    type="number"
                    min="10" max="60"
                    value={draft.refreshIntervalSeconds}
                    onChange={(e) => set("refreshIntervalSeconds", parseInt(e.target.value || "30", 10))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-gray-500">Audio chunk + auto-refresh interval.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Whisper Language</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={draft.whisperLanguage}
                    onChange={(e) => set("whisperLanguage", e.target.value)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono"
                  />
                  <p className="mt-1 text-xs text-gray-500">ISO code (e.g., en, es, fr).</p>
                </div>
              </div>
            </>
          )}

          {tab === "suggestion" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Suggestion Prompt</label>
              <p className="text-xs text-gray-500 mb-2">
                Use <code className="bg-gray-100 px-1 rounded">{"{transcript_context}"}</code> for transcript injection.
              </p>
              <textarea
                value={draft.suggestionPrompt}
                onChange={(e) => set("suggestionPrompt", e.target.value)}
                rows={18}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}

          {tab === "detail" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Detail Prompt</label>
              <p className="text-xs text-gray-500 mb-2">
                Placeholders: <code className="bg-gray-100 px-1">{"{full_transcript}"}</code>,{" "}
                <code className="bg-gray-100 px-1">{"{suggestion_type}"}</code>,{" "}
                <code className="bg-gray-100 px-1">{"{suggestion_title}"}</code>,{" "}
                <code className="bg-gray-100 px-1">{"{suggestion_description}"}</code>,{" "}
                <code className="bg-gray-100 px-1">{"{detailed_prompt}"}</code>.
              </p>
              <textarea
                value={draft.detailPrompt}
                onChange={(e) => set("detailPrompt", e.target.value)}
                rows={18}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}

          {tab === "chat" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chat Prompt</label>
              <p className="text-xs text-gray-500 mb-2">
                Placeholders: <code className="bg-gray-100 px-1">{"{full_transcript}"}</code>,{" "}
                <code className="bg-gray-100 px-1">{"{chat_history}"}</code>.
              </p>
              <textarea
                value={draft.chatPrompt}
                onChange={(e) => set("chatPrompt", e.target.value)}
                rows={18}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-5 py-3">
          <button onClick={reset} className="text-sm text-gray-600 underline hover:text-gray-800">
            Reset to defaults
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-md border border-gray-300 bg-white px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={save} className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
