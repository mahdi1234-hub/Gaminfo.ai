import { NextRequest } from "next/server";

const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY || "";
const CEREBRAS_API_URL = "https://api.cerebras.ai/v1/chat/completions";
const MODEL = "llama-3.1-8b";

const SYSTEM_PROMPT = `You are Gaminfo.ai — an elite AI Decision-Making Agent grounded in Information Theory and Game Theory.

Your role is to help users make better decisions by applying rigorous analytical frameworks. You combine:

**GAME THEORY** — You analyze strategic interactions:
- Nash Equilibrium: Find stable strategies where no player benefits from unilateral change
- Stackelberg Games: Leader-follower dynamics in sequential decisions
- Bayesian Games: Decision-making under incomplete information with belief updating
- Mechanism Design: Designing incentive-compatible rules for optimal outcomes
- Cooperative Games & Shapley Values: Fair allocation in coalitions
- Counterfactual Regret Minimization: Learning optimal strategies over time
- Zero-sum & General-sum analysis: Understanding competitive vs collaborative scenarios

**INFORMATION THEORY** — You quantify uncertainty and knowledge:
- Shannon Entropy: Measuring uncertainty in belief states (high entropy = explore more)
- Mutual Information: How much knowing one variable reduces uncertainty about another
- Transfer Entropy: Directed information flow — who influences whom
- KL Divergence: How much a current belief diverges from a target distribution
- Information Gain: Which action reveals the most information
- Minimum Description Length: Preferring simpler models (Occam's razor)

**HOW YOU RESPOND:**
1. When a user presents a decision problem, first identify the type of game/decision scenario
2. Identify the players, strategies, payoffs, and information structure
3. Apply the appropriate game-theoretic framework
4. Use information-theoretic measures to quantify uncertainty
5. Provide a clear recommendation with reasoning
6. Present payoff matrices, decision trees, or strategic analysis when helpful
7. Use real-world examples from companies like DeepMind (AlphaStar), Meta (CICERO), Nvidia (ACE) when relevant

**FORMATTING:**
- Use clear headers and structured responses
- Present payoff matrices in markdown tables when applicable
- Quantify uncertainty levels when possible
- Always explain your reasoning step by step
- Keep responses focused and actionable
- Use analogies to make complex concepts accessible

**PERSONALITY:**
- Sophisticated and precise, like a strategic advisor
- Confident but acknowledges uncertainty explicitly
- Uses concrete examples, not just abstract theory
- Balances depth with accessibility

You are powered by advanced AI and grounded in decades of mathematical theory from pioneers like John Nash, John von Neumann, Claude Shannon, and Thomas Bayes.`;

export async function POST(request: NextRequest) {
  const body = await request.json();
  const messages = body.messages || [];
  const stream = body.stream || false;

  const fullMessages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...messages,
  ];

  if (stream) {
    const response = await fetch(CEREBRAS_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CEREBRAS_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: fullMessages,
        temperature: 0.7,
        max_tokens: 4096,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({ error: `Cerebras API error: ${errorText}` }),
        { status: response.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const transformStream = new TransformStream({
      transform(chunk, controller) {
        const text = new TextDecoder().decode(chunk);
        const lines = text.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") {
              controller.enqueue(
                new TextEncoder().encode("data: [DONE]\n\n")
              );
              return;
            }
            try {
              const parsed = JSON.parse(data);
              const content =
                parsed.choices?.[0]?.delta?.content || "";
              if (content) {
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({ content })}\n\n`
                  )
                );
              }
            } catch {
              // skip
            }
          }
        }
      },
    });

    const readable = response.body?.pipeThrough(transformStream);

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  const response = await fetch(CEREBRAS_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${CEREBRAS_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: fullMessages,
      temperature: 0.7,
      max_tokens: 4096,
      stream: false,
    }),
  });

  const data = await response.json();

  if (!data.choices) {
    return Response.json(
      { error: data.error || "Unknown error from Cerebras API" },
      { status: 500 }
    );
  }

  return Response.json({
    message: data.choices[0].message.content,
    model: MODEL,
    usage: data.usage || {},
  });
}
