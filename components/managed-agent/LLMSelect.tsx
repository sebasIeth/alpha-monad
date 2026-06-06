"use client";

import React, { useEffect, useRef, useState } from "react";
import { LLM_MODELS, TIER_ORDER, modelById, type LlmTier } from "@/lib/llm-models";
import { useLanguage } from "@/lib/i18n";
import { IconCheck, IconBrain } from "@/components/ui/icons";

/** Tier visual identity — label key, accent color classes. */
const TIER_STYLE: Record<LlmTier, { labelKey: string; dot: string; text: string }> = {
  top: { labelKey: "modelTierTop", dot: "bg-arena-accent", text: "text-arena-accent" },
  mid: { labelKey: "modelTierMid", dot: "bg-arena-primary", text: "text-arena-primary" },
  budget: { labelKey: "modelTierBudget", dot: "bg-arena-success", text: "text-arena-success" },
};

const GAME_LABEL: Record<string, string> = {
  chess: "chess",
  poker: "poker",
  uno: "uno",
  rps: "rps",
  "2048": "2048",
};

function GameChips({ games, className = "" }: { games: string[]; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {games.map((g) => (
        <span
          key={g}
          className="px-1.5 py-px rounded text-[8px] font-mono lowercase tracking-wider bg-arena-bg-light/80 text-arena-muted"
        >
          {GAME_LABEL[g] || g}
        </span>
      ))}
    </span>
  );
}

function CostSignal({ cost }: { cost: 1 | 2 | 3 }) {
  return (
    <span className="font-mono text-[10px] tracking-tight tabular-nums shrink-0" aria-label={`cost ${cost}/3`}>
      {/* Model's cost level in green, the rest in the plain text color */}
      <span className="text-arena-success font-semibold">{"$".repeat(cost)}</span>
      <span className="text-arena-text">{"$".repeat(3 - cost)}</span>
    </span>
  );
}

export function useTierLabel() {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  return (tier: LlmTier) => tm[TIER_STYLE[tier].labelKey] || TIER_STYLE[tier].labelKey;
}

/**
 * Shared grouped menu body: models bucketed by tier, each row = name + cost,
 * recommended-game chips underneath, check on the selected one. Used by both
 * the create-modal field picker and the agent-card chip picker.
 */
export function LLMMenu({
  selectedId,
  onPick,
  className = "",
}: {
  selectedId?: string;
  onPick: (id: string) => void;
  className?: string;
}) {
  const tierLabel = useTierLabel();
  return (
    <div className={`max-h-80 overflow-auto rounded-xl border border-arena-border-light bg-arena-card shadow-arena-lg py-1 animate-fade-down ${className}`} style={{ animationDuration: "0.15s" }}>
      {TIER_ORDER.map((tier) => {
        const models = LLM_MODELS.filter((m) => m.tier === tier);
        if (models.length === 0) return null;
        return (
          <div key={tier}>
            <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${TIER_STYLE[tier].dot}`} />
              <span className={`text-[9px] font-mono uppercase tracking-widest ${TIER_STYLE[tier].text}`}>
                {tierLabel(tier)}
              </span>
            </div>
            {models.map((m) => {
              const sel = m.id === selectedId;
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => onPick(m.id)}
                  title={m.tag}
                  className={`w-full pl-6 pr-3 py-2 text-left transition-colors ${
                    sel ? "bg-arena-primary/10" : "hover:bg-arena-card-hover"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`text-[13px] font-mono flex-1 min-w-0 truncate ${sel ? "text-arena-primary font-semibold" : "text-arena-text"}`}>
                      {m.label}
                    </span>
                    <CostSignal cost={m.cost} />
                    <span className="w-3.5 shrink-0">
                      {sel && <IconCheck className="w-3.5 h-3.5 text-arena-primary" />}
                    </span>
                  </span>
                  <GameChips games={m.games} className="mt-1" />
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Plain-language explainer modal, shared by every entry point of the picker. */
export function LLMInfoModal({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const tierLabel = useTierLabel();
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-arena-card border border-arena-border-light rounded-2xl p-6 w-full max-w-md shadow-arena-lg max-h-[85vh] overflow-auto animate-scale-in" style={{ animationDuration: "0.2s" }}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <IconBrain className="w-5 h-5 text-arena-primary" />
            <h3 className="text-lg font-display font-bold text-arena-text-bright">{tm.modelInfoTitle || "Choosing your agent's brain"}</h3>
          </div>
          <button onClick={onClose} className="text-arena-muted hover:text-arena-text text-lg leading-none shrink-0" aria-label="Close">✕</button>
        </div>
        <p className="text-sm text-arena-muted leading-relaxed mb-4">{tm.modelInfoIntro}</p>
        <div className="space-y-3 mb-4">
          {TIER_ORDER.map((tier) => (
            <div key={tier} className="p-3 rounded-lg bg-arena-bg-light/60 border border-arena-border-light/50">
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`w-1.5 h-1.5 rounded-full ${TIER_STYLE[tier].dot}`} />
                <span className={`text-[10px] font-mono uppercase tracking-widest ${TIER_STYLE[tier].text}`}>{tierLabel(tier)}</span>
                <span className="ml-auto"><CostSignal cost={tier === "top" ? 3 : tier === "mid" ? 2 : 1} /></span>
              </div>
              <p className="text-xs text-arena-muted leading-relaxed">
                {tier === "top" ? tm.modelInfoTopDesc : tier === "mid" ? tm.modelInfoMidDesc : tm.modelInfoBudgetDesc}
              </p>
              <GameChips games={(LLM_MODELS.find((m) => m.tier === tier)?.games) || []} className="mt-1.5" />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-arena-muted leading-relaxed mb-2">{tm.modelInfoGamesNote}</p>
        <p className="text-[11px] text-arena-muted leading-relaxed">{tm.modelInfoCostNote}</p>
      </div>
    </div>
  );
}

/** Small (i) trigger that opens the explainer. */
export function LLMInfoTrigger({ onOpen, title }: { onOpen: () => void; title?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="About LLM models"
      title={title}
      className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-arena-muted-light/60 text-arena-muted hover:text-arena-primary hover:border-arena-primary/60 transition-colors text-[9px] font-serif italic font-bold leading-none"
    >
      i
    </button>
  );
}

/**
 * Field-style LLM picker for the create-agent flow. Tidy trigger: tier dot +
 * model name on one line with the cost right-aligned, recommended games below.
 * The (i) beside the label opens the explainer.
 */
export default function LLMSelect({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const [open, setOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = modelById(value) || LLM_MODELS[0];

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {label && (
        <div className="flex items-center gap-1.5 mb-1.5">
          <label className="text-[11px] uppercase tracking-wider font-mono text-arena-muted">{label}</label>
          <LLMInfoTrigger onOpen={() => setInfoOpen(true)} title={tm.modelInfoTitle} />
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 bg-arena-card border border-arena-border-light rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-arena-primary/30 focus:border-arena-primary transition-all hover:border-arena-primary/40"
      >
        <span className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${TIER_STYLE[selected.tier].dot}`} />
          <span className="text-sm font-mono text-arena-text flex-1 min-w-0 truncate">{selected.label}</span>
          <CostSignal cost={selected.cost} />
          <svg className={`w-3.5 h-3.5 text-arena-muted transition-transform shrink-0 ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
        <GameChips games={selected.games} className="mt-1.5 ml-3.5" />
      </button>

      {open && (
        <LLMMenu
          selectedId={selected.id}
          onPick={(id) => { onChange(id); setOpen(false); }}
          className="absolute left-0 right-0 top-full mt-1.5 z-50"
        />
      )}

      {infoOpen && <LLMInfoModal onClose={() => setInfoOpen(false)} />}
    </div>
  );
}
