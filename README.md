# Gaminfo.ai

**AI Decision Intelligence Agent** powered by Information Theory and Game Theory.

An end-to-end AI decision-making application that combines game-theoretic analysis with information-theoretic reasoning to help users make optimal strategic decisions.

## Architecture

```
Gaminfo.ai/
├── frontend/          # Next.js 16 app with Tailwind CSS
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx          # Main chat page
│   │   │   ├── layout.tsx        # Root layout with fonts
│   │   │   ├── globals.css       # NOVERA-inspired theme
│   │   │   └── api/chat/route.ts # API route (Cerebras proxy)
│   │   └── components/
│   │       └── Chat.tsx          # Chat UI component
│   └── package.json
├── backend/           # FastAPI backend
│   ├── api/
│   │   └── index.py              # FastAPI app with Cerebras LLM
│   ├── requirements.txt
│   └── vercel.json
└── README.md
```

## Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS v4, Framer Motion
- **Backend**: FastAPI, Python 3.x
- **AI/LLM**: Cerebras Cloud (Llama 3.1 8B)
- **Deployment**: Vercel (both frontend and backend)
- **UI Theme**: NOVERA-inspired luxury design with serif typography, glassmorphism, and smooth animations

## Features

### AI Agent Capabilities
- **Nash Equilibrium Analysis** — Find stable strategies in competitive scenarios
- **Stackelberg Game Modeling** — Leader-follower dynamics for sequential decisions
- **Bayesian Decision Making** — Reasoning under incomplete information
- **Information Gain Optimization** — Entropy-based exploration strategies
- **Payoff Matrix Generation** — Visual strategic analysis
- **Real-world Case Studies** — References to DeepMind, Meta, Nvidia implementations

### UI/UX
- Dark luxury theme inspired by NOVERA design language
- Streaming AI responses with real-time rendering
- Markdown rendering for structured responses (tables, code, headers)
- Glassmorphism effects with backdrop blur
- Playfair Display serif font for headings
- Responsive design for all screen sizes
- Suggestion prompts for quick start

## Deployments

- **Frontend**: [gaminfo-ai.vercel.app](https://gaminfo-ai.vercel.app)
- **Backend API**: [gaminfo-api.vercel.app](https://gaminfo-api.vercel.app)

## Game Theory + Information Theory Framework

The AI agent applies concepts from:

| Theory | Concepts | Application |
|--------|----------|-------------|
| Game Theory | Nash Equilibrium, Stackelberg, Bayesian Games, CFR | Strategic decision analysis |
| Information Theory | Shannon Entropy, Mutual Information, KL Divergence | Uncertainty quantification |
| Mechanism Design | Incentive compatibility, auction design | System design optimization |
| Cooperative Games | Shapley values, coalition formation | Fair allocation problems |

## Development

```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend (local)
cd backend
pip install -r requirements.txt
uvicorn api.index:app --reload
```

## Environment Variables

- `CEREBRAS_API_KEY` — Cerebras Cloud API key for Llama 3.1 8B access

## License

MIT
