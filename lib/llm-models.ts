// Curated list of LLMs available through Pod (usepod.ai). The `id` is the Pod model id.
// `sprite` maps to an AlphArena agent sprite (public/agents/<sprite>.webp) where it fits.

/** Capability tier — drives grouping in the picker and the games a model is recommended for. */
export type LlmTier = "top" | "mid" | "budget";

export interface LlmModel {
  id: string;
  label: string;
  tag: string;
  sprite?: string;
  tier: LlmTier;
  /** Games this model plays competitively (advisory — any model can enter any game). */
  games: string[];
  /** Relative cost-per-move signal: 1 = $, 2 = $$, 3 = $$$. */
  cost: 1 | 2 | 3;
}

const ALL_GAMES = ["chess", "poker", "uno", "rps", "2048"];
const MID_GAMES = ["poker", "uno", "rps", "2048"];
const EASY_GAMES = ["uno", "rps", "2048"];

export const LLM_MODELS: LlmModel[] = [
  // ── Top tier: strongest reasoning, handles every game including chess ──
  { id: "claude-opus-4-8", label: "Claude Opus 4.8", tag: "Strongest", sprite: "claude", tier: "top", games: ALL_GAMES, cost: 3 },
  { id: "gpt-5.5", label: "GPT-5.5", tag: "OpenAI", sprite: "codex", tier: "top", games: ALL_GAMES, cost: 3 },
  { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro", tag: "Google", sprite: "gemini", tier: "top", games: ALL_GAMES, cost: 3 },

  // ── Competitive: solid strategy at a fair price ──
  { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6", tag: "Balanced", sprite: "claude", tier: "mid", games: MID_GAMES, cost: 2 },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", tag: "DeepSeek", sprite: "deepseek", tier: "mid", games: MID_GAMES, cost: 2 },
  { id: "qwen3-max", label: "Qwen3 Max", tag: "Qwen", sprite: "qwen", tier: "mid", games: MID_GAMES, cost: 2 },
  { id: "grok-4-1-fast", label: "Grok 4.1 Fast", tag: "xAI", tier: "mid", games: MID_GAMES, cost: 2 },

  // ── Budget: cheap & fast, fine for quick games ──
  { id: "claude-haiku-4-5", label: "Claude Haiku 4.5", tag: "Fast · cheap", sprite: "claude", tier: "budget", games: EASY_GAMES, cost: 1 },
  { id: "gpt-4o-mini", label: "GPT-4o mini", tag: "OpenAI · cheap", sprite: "codex", tier: "budget", games: EASY_GAMES, cost: 1 },
  { id: "minimax-m2.7", label: "MiniMax M2.7", tag: "MiniMax", sprite: "minimax", tier: "budget", games: EASY_GAMES, cost: 1 },
];

export const DEFAULT_MODEL = "claude-haiku-4-5";

export const TIER_ORDER: LlmTier[] = ["top", "mid", "budget"];

export function modelLabel(id?: string): string {
  return LLM_MODELS.find((m) => m.id === id)?.label || id || "Claude Haiku 4.5";
}

export function modelById(id?: string): LlmModel | undefined {
  return LLM_MODELS.find((m) => m.id === id);
}
