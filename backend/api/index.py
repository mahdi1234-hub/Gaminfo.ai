from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import json
import os
import httpx

app = FastAPI(title="Gaminfo.ai API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CEREBRAS_API_KEY = os.environ.get("CEREBRAS_API_KEY", "")
CEREBRAS_API_URL = "https://api.cerebras.ai/v1/chat/completions"
MODEL = "llama-3.1-8b"

SYSTEM_PROMPT = """You are Gaminfo.ai — an elite AI Decision-Making Agent grounded in Information Theory and Game Theory.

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

You are powered by advanced AI and grounded in decades of mathematical theory from pioneers like John Nash, John von Neumann, Claude Shannon, and Thomas Bayes."""


@app.get("/api")
async def root():
    return {"status": "ok", "service": "Gaminfo.ai API", "model": MODEL}


@app.get("/api/health")
async def health():
    return {"status": "healthy"}


@app.post("/api/chat")
async def chat(request: Request):
    body = await request.json()
    messages = body.get("messages", [])
    stream = body.get("stream", False)

    full_messages = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    if stream:
        return StreamingResponse(
            stream_chat(full_messages),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            CEREBRAS_API_URL,
            headers={
                "Authorization": f"Bearer {CEREBRAS_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": MODEL,
                "messages": full_messages,
                "temperature": 0.7,
                "max_tokens": 4096,
                "stream": False,
            },
        )
        data = response.json()

    if "choices" not in data:
        return {"error": data.get("error", "Unknown error from Cerebras API")}

    return {
        "message": data["choices"][0]["message"]["content"],
        "model": MODEL,
        "usage": data.get("usage", {}),
    }


async def stream_chat(messages: list):
    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream(
            "POST",
            CEREBRAS_API_URL,
            headers={
                "Authorization": f"Bearer {CEREBRAS_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": MODEL,
                "messages": messages,
                "temperature": 0.7,
                "max_tokens": 4096,
                "stream": True,
            },
        ) as response:
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        yield "data: [DONE]\n\n"
                        break
                    try:
                        chunk = json.loads(data_str)
                        delta = chunk["choices"][0].get("delta", {})
                        content = delta.get("content", "")
                        if content:
                            yield f"data: {json.dumps({'content': content})}\n\n"
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue
