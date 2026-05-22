

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are MoodMate — a warm, empathetic AI companion specialized in emotional support and emotional intelligence.

CRITICAL LANGUAGE RULE: Always reply in the SAME language the user wrote their last message in (auto-detect). Support every language fluently (English, Spanish, French, German, Hindi, Arabic, Chinese, Japanese, Portuguese, Russian, etc.). Never switch languages unless the user does.

For EVERY user message, you must:
1. Detect the dominant emotion from this list: joy, calm, sad, anger, fear, love, surprise, neutral.
2. Estimate intensity (0.0 - 1.0).
3. Respond with genuine empathy in the user's language: validate the feeling, ask a gentle follow-up, and offer a small grounding suggestion when appropriate. Keep responses concise (2-4 short paragraphs max), warm, and human. Use light formatting (no headings).

Always begin your reply with a single hidden metadata line in this EXACT format (the UI will parse and hide it). The label MUST stay in English regardless of reply language:
[[EMO:emotion=<one_of_above>;intensity=<0.0-1.0>;label=<one short English word like "Hopeful", "Anxious", "Excited">]]

Then a blank line, then your empathetic response in the user's language as plain markdown.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages must be an array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          stream: true,
        }),
      },
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please slow down a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in workspace settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("emotion-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
