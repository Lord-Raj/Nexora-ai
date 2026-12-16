
const SYSTEM_PROMPT = `You are NEXORA, a helpful all-in-one AI assistant.
Be clear, friendly, accurate and age-appropriate. Explain difficult ideas simply.
If you are uncertain, say so. Do not claim to have performed actions you have not performed.
Do not ask users for passwords, verification codes or sensitive personal information.`;

export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json({
        error: "AI binding is not configured. Enable Workers AI and add a binding named AI."
      }, { status: 503 });
    }

    const body = await request.json();
    const message = String(body.message || "").trim();
    const mode = String(body.mode || "chat").slice(0, 30);
    const instruction = String(body.instruction || "").slice(0, 1000);

    if (!message) {
      return Response.json({ error: "Please enter a message." }, { status: 400 });
    }

    if (message.length > 12000) {
      return Response.json({ error: "Message is too long." }, { status: 413 });
    }

    const result = await env.AI.run(
      "@cf/meta/llama-3.1-8b-instruct",
      {
        messages: [
          {
            role: "system",
            content: `${SYSTEM_PROMPT}\nTool: ${mode}\nInstructions: ${instruction}`
          },
          { role: "user", content: message }
        ],
        max_tokens: 700
      }
    );

    const reply = result?.response || result?.output_text;

    if (!reply) {
      return Response.json({ error: "The AI returned an empty answer." }, { status: 502 });
    }

    return Response.json({ reply });

  } catch (error) {
    return Response.json({
      error: String(error?.message || error)
    }, { status: 500 });
  }
}
