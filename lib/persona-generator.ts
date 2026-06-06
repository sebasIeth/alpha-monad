import type { Persona, Vibe } from "./types";
import { SPRITE_KEYS, getAgentSprite } from "@/components/ui/AgentAvatar";

const ADJECTIVES = [
  "Funky", "Brave", "Silent", "Neon", "Iron", "Quick", "Bold", "Zen",
  "Clever", "Wild", "Steel", "Night", "Fire", "Swift", "Mystic", "Cosmic",
  "Storm", "Nova", "Shadow", "Blaze", "Frost", "Gold", "Jade", "Onyx",
  "Ruby", "Titan", "Pixel", "Ghost", "Rogue", "Apex",
];

const ANIMALS = [
  "Octopus", "Cheetah", "Penguin", "Fox", "Wolf", "Jaguar", "Hawk", "Panda",
  "Raven", "Bear", "Tiger", "Owl", "Dragon", "Eagle", "Lion", "Cat",
  "Shark", "Falcon", "Lynx", "Mantis",
];

// Avatars are the AlphArena agent sprite keys (rendered from /agents/<key>.webp).
export const AVATARS = SPRITE_KEYS;

export const VIBES: { value: Vibe; label: string; descriptionKey: string }[] = [
  { value: "aggressive", label: "Aggressive", descriptionKey: "vibeAggressiveDesc" },
  { value: "balanced", label: "Balanced", descriptionKey: "vibeBalancedDesc" },
  { value: "defensive", label: "Defensive", descriptionKey: "vibeDefensiveDesc" },
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomName(): string {
  return `${pick(ADJECTIVES)}${pick(ANIMALS)}`;
}

export function randomPersona(): Persona {
  return {
    name: randomName(),
    avatar: pick(AVATARS),
    vibe: pick(["aggressive", "balanced", "defensive"] as const),
  };
}

/** Resolve a persona's sprite URL: avatar holds a sprite key, else derive from name. */
export function personaSpriteUrl(persona: { avatar?: string; name?: string }): string {
  const a = persona?.avatar || "";
  if ((SPRITE_KEYS as readonly string[]).includes(a)) return `/agents/${a}.webp`;
  return getAgentSprite(persona?.name || a || "agent");
}
