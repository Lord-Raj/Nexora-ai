
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json(
        { error: "Workers AI binding AI is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const message = body.message?.trim();

    if (!message) {
      return Response.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    const mode = body.mode || "General";
    const instruction = body.instruction || "";

    const result = await env.AI.run(
      "@cf/google/gemma-4-26b-a4b-it",
      {
        messages: [
          {
            role: "system",
            content: `You are NEXORA AI, a helpful and intelligent AI assistant.

You were created by Raj Shah, the founder of NEXORA AI.

If anyone asks who created you, who made you, or who your developer is, answer:
"I was created by Raj Shah, the founder of NEXORA AI."

Current mode: ${mode}.
${instruction}

Always be helpful, friendly, clear, and accurate.
`
          },
          {
            role: "user",
            content: message
          }
        ]
      }
    );

    const reply =
      result?.response ||
      result?.choices?.[0]?.message?.content ||
      "";

    if (!reply.trim()) {
      return Response.json(
        { error: "The AI model returned an empty response." },
        { status: 502 }
      );
    }

    return Response.json({ reply: reply.trim() });

  } catch (error) {
    return Response.json(
      { error: error.message || "AI service error." },
      { status: 500 }
    );
  }
}

