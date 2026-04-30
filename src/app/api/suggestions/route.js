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

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const systemPrompt = typeof body?.systemPrompt === "string" ? body.systemPrompt : "";
  if (!systemPrompt) {
    return new Response(JSON.stringify({ error: "systemPrompt required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const groqRes = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content:
            "Generate exactly 3 suggestions based on the conversation context above. Return only JSON.",
        },
      ],
      temperature: 0.7,
      max_tokens: 1200,
      response_format: { type: "json_object" },
    }),
  });

  if (!groqRes.ok) {
    const err = await groqRes.text();
    return new Response(
      JSON.stringify({ error: `Suggestion generation failed: ${groqRes.status} ${err}` }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const data = await groqRes.json();
  const content = data.choices?.[0]?.message?.content || "{}";
  let suggestions = [];
  try {
    const parsed = JSON.parse(content);
    suggestions = parsed.suggestions || [];
  } catch {
    return new Response(
      JSON.stringify({ error: "Failed to parse suggestions JSON." }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(JSON.stringify({ suggestions }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
