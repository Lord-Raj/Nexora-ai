
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json(
        { error: "AI binding is missing." },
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

    const result = await env.AI.run(
      "@cf/google/gemma-4-26b-a4b-it",
      {
        messages: [
          {
            role: "system",
            content: `You are NEXORA AI, a helpful assistant.
You were created by Raj Shah, the founder of NEXORA AI.
If anyone asks who created you, who made you,
or who your developer is, answer:
"I was created by Raj Shah, the founder of NEXORA AI.". ${body.instruction || "Be helpful and clear."}`
          },
          {
            role: "user",
            content: message
          }
        ]
      }
    );

    const reply =
      typeof result === "string"
        ? result
        : result?.response ||
          result?.choices?.[0]?.message?.content ||
          "";

    if (!reply.trim()) {
      return Response.json({
        error: "Gemma returned no readable answer.",
        diagnostic: JSON.stringify(result).slice(0, 1500)
      }, { status: 502 });
    }

    return Response.json({ reply: reply.trim() });

  } catch (error) {
    return Response.json({
      error: error.message || "AI service error."
    }, { status: 500 });
  }
}

