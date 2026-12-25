
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, message: "Mathan AI Backend Ready" });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const auth = request.headers.get("Authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

        if (!token) {
          return Response.json({ error: "Please sign in first." }, { status: 401 });
        }

        const supa = await fetch(
          `${env.VITE_SUPABASE_URL}/auth/v1/user`,
          {
            headers: {
              apikey: env.VITE_SUPABASE_ANON_KEY,
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!supa.ok) {
          return Response.json({ error: "Please sign in again." }, { status: 401 });
        }

        if (!env.AI_API_KEY) {
          return Response.json({ error: "AI API key missing." }, { status: 503 });
        }

        const body = await request.json();
        const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : [];

        if (!messages.length) {
          return Response.json({ error: "Enter a message." }, { status: 400 });
        }

        const modes = {
          "Textile QC": "You are a textile quality control expert.",
          "Coding AI": "You are an expert coding assistant.",
          "AI Design": "You are a professional design assistant.",
          "Translation": "Translate accurately and preserve technical terms.",
          "Documents": "You are a document assistant.",
          "Video AI": "You are a video planning assistant."
        };

        const mode = body.mode || "AI Chat";

        const response = await fetch(
          `${(env.AI_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "")}/chat/completions`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.AI_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "openai/gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: `${modes[mode] || "You are Mathan AI, a helpful multilingual assistant."} Reply in the user's language.`
                },
                ...messages.map(m => ({
                  role: m.role === "assistant" ? "assistant" : "user",
                  content: String(m.content || "").slice(0, 20000)
                }))
              ]
            })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          return Response.json(
            { error: result.error?.message || "AI request failed." },
            { status: response.status }
          );
        }

        return Response.json({
          answer: result.choices?.[0]?.message?.content || "No response."
        });

      } catch (error) {
        return Response.json(
          { error: "Backend error: " + error.message },
          { status: 500 }
        );
      }
    }

    return Response.json({ error: "API route not found." }, { status: 404 });
  }
};
