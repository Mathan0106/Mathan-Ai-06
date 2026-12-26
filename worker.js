
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      });

    // CORS
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Health check
    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        message: "Mathan AI Backend Ready"
      });
    }

    // AI Chat API
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        // Check Supabase settings
        if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
          return json({
            error: "Supabase configuration missing."
          }, 503);
        }

        // Check AI API key
        if (!env.AI_API_KEY) {
          return json({
            error: "AI API key missing. Check Cloudflare Secret."
          }, 503);
        }

        // Verify login token
        const auth = request.headers.get("Authorization") || "";
        const token = auth.startsWith("Bearer ")
          ? auth.slice(7)
          : "";

        if (!token) {
          return json({
            error: "Please sign in first."
          }, 401);
        }

        const supabaseUrl = env.VITE_SUPABASE_URL.replace(/\/$/, "");

        const supabaseResponse = await fetch(
          `${supabaseUrl}/auth/v1/user`,
          {
            headers: {
              apikey: env.VITE_SUPABASE_ANON_KEY,
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!supabaseResponse.ok) {
          return json({
            error: "Login expired. Please sign in again."
          }, 401);
        }

        // Read user message
        const body = await request.json();

        const messages = Array.isArray(body.messages)
          ? body.messages.slice(-16)
          : [];

        if (!messages.length) {
          return json({
            error: "Please enter a message."
          }, 400);
        }

        // AI Modes
        const modes = {
          "AI Chat":
            "You are Mathan AI, a helpful multilingual AI assistant.",

          "Textile QC":
            "You are a professional textile quality control expert. Help with fabric inspection, bag inspection, stitching defects, measurements, tolerance, carton packing and QC reports.",

          "Coding AI":
            "You are an expert software developer. Explain coding clearly and provide working code.",

          "AI Design":
            "You are a professional graphic designer. Help with Photoshop, Illustrator, CorelDRAW, layouts, colors and creative design.",

          "Translation":
            "You are a professional translator. Translate accurately and preserve technical terms.",

          "Documents":
            "You are a professional document assistant. Help create, edit, format and summarize documents.",

          "Video AI":
            "You are a professional video planning assistant. Help with video scripts, scenes, editing plans and storyboards."
        };

        const mode = body.mode || "AI Chat";

        const systemMessage =
          modes[mode] ||
          "You are Mathan AI, a helpful multilingual assistant.";

        // OpenRouter API
        const baseUrl = (
          env.AI_BASE_URL || "https://openrouter.ai/api/v1"
        ).replace(/\/$/, "");

        const aiResponse = await fetch(
          `${baseUrl}/chat/completions`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.AI_API_KEY}`,
              "Content-Type": "application/json",
              "HTTP-Referer": url.origin,
              "X-Title": "Mathan AI"
            },
            body: JSON.stringify({
              model: "openai/gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content:
                    systemMessage +
                    " Reply in the same language used by the user. Support Tamil and English."
                },
                ...messages.map((message) => ({
                  role:
                    message.role === "assistant"
                      ? "assistant"
                      : "user",
                  content: String(message.content || "").slice(0, 20000)
                }))
              ],
              temperature: 0.7
            })
          }
        );

        const result = await aiResponse.json();

        if (!aiResponse.ok) {
          console.error("OpenRouter error:", result);

          return json({
            error:
              result.error?.message ||
              "AI service request failed."
          }, aiResponse.status);
        }

        const answer =
          result.choices?.[0]?.message?.content;

        if (!answer) {
          return json({
            error: "AI returned an empty response."
          }, 502);
        }

        return json({
          success: true,
          answer
        });

      } catch (error) {
        console.error("Mathan AI error:", error);

        return json({
          error: "Backend error: " + error.message
        }, 500);
      }
    }

    return json({
      error: "API route not found."
    }, 404);
  }
};

