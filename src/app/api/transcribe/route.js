export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const GROQ_BASE = "https://api.groq.com/openai/v1";

export async function POST(request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Server is missing GROQ_API_KEY." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  let incoming;
  try {
    incoming = await request.formData();
  } catch (e) {
    return new Response(
      JSON.stringify({ error: "Invalid form data." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const file = incoming.get("file");
  if (!file) {
    return new Response(
      JSON.stringify({ error: "Missing file." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const language = incoming.get("language") || "en";
  const prompt = incoming.get("prompt") || "";

  const upstream = new FormData();
  upstream.append("file", file, "audio.webm");
  upstream.append("model", "whisper-large-v3");
  upstream.append("language", language);
  upstream.append("response_format", "text");
  if (prompt) upstream.append("prompt", String(prompt).slice(-800));

  const groqRes = await fetch(`${GROQ_BASE}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: upstream,
  });

  if (!groqRes.ok) {
    const err = await groqRes.text();
    return new Response(
      JSON.stringify({ error: `Transcription failed: ${groqRes.status} ${err}` }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const text = (await groqRes.text()).trim();
  return new Response(JSON.stringify({ text }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
