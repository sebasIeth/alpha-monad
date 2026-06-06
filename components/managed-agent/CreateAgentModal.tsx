"use client";

import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useLanguage } from "@/lib/i18n";
import { api } from "@/lib/api";
import { randomPersona, randomName, AVATARS } from "@/lib/persona-generator";
import { DEFAULT_MODEL } from "@/lib/llm-models";
import LLMSelect from "./LLMSelect";
import type { ManagedAgent, Persona } from "@/lib/types";
import { IconShuffle, IconBolt } from "@/components/ui/icons";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (agent: ManagedAgent) => void;
}

export default function CreateAgentModal({ isOpen, onClose, onCreated }: Props) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  // Personality picker removed — default every agent to a neutral "balanced" vibe.
  const [persona, setPersona] = useState<Persona>(() => ({ ...randomPersona(), vibe: "balanced" }));
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [takenAvatars, setTakenAvatars] = useState<string[]>([]);

  // Load taken avatars when modal opens
  useEffect(() => {
    if (isOpen) {
      api.getTakenAvatars().then(setTakenAvatars).catch(() => {});
    }
  }, [isOpen]);

  // If current selected avatar is taken, auto-select the first available one
  useEffect(() => {
    if (takenAvatars.length > 0 && takenAvatars.includes(persona.avatar)) {
      const available = AVATARS.find((a) => !takenAvatars.includes(a));
      if (available) setPersona((p) => ({ ...p, avatar: available }));
    }
  }, [takenAvatars]);

  async function handleCreate() {
    setSubmitting(true);
    setError(null);
    try {
      const agent = await api.createManagedAgent(persona, model);
      onCreated(agent);
      onClose();
    } catch (e: any) {
      setError(e?.message || "Failed to create agent");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={tm.createTitle}>
      <p className="text-sm text-arena-muted mb-5">{tm.createSubtitle}</p>

      {/* Name */}
      <div className="mb-5">
        <label className="text-[11px] uppercase tracking-wider font-mono text-arena-muted">
          {tm.nameLabel}
        </label>
        <div className="flex gap-2 mt-1.5">
          <input
            type="text"
            value={persona.name}
            onChange={(e) => setPersona({ ...persona, name: e.target.value })}
            maxLength={30}
            className="flex-1 px-3 py-2.5 bg-arena-card border border-arena-border-light rounded-lg text-arena-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-arena-primary/30 focus:border-arena-primary transition-all"
          />
          <button
            type="button"
            onClick={() => setPersona({ ...persona, name: randomName() })}
            className="px-3 py-2 border border-arena-border-light rounded-lg text-xs font-mono text-arena-muted hover:bg-arena-primary/5 hover:text-arena-primary transition-colors inline-flex items-center gap-1.5"
            title={tm.nameRandomize}
          >
            <IconShuffle className="w-3.5 h-3.5" /> {tm.nameRandomize}
          </button>
        </div>
      </div>

      {/* Avatar */}
      <div className="mb-5">
        <label className="text-[11px] uppercase tracking-wider font-mono text-arena-muted">
          {tm.avatarLabel}
        </label>
        <div className="grid grid-cols-4 gap-2 mt-1.5">
          {AVATARS.map((a) => {
            const isTaken = takenAvatars.includes(a);
            return (
              <button
                type="button"
                key={a}
                disabled={isTaken}
                onClick={() => !isTaken && setPersona({ ...persona, avatar: a })}
                className={`relative aspect-square rounded-lg border-2 overflow-hidden transition-all ${
                  isTaken
                    ? "border-arena-border-light opacity-30 cursor-not-allowed grayscale"
                    : persona.avatar === a
                      ? "border-arena-primary bg-arena-primary/5 scale-105"
                      : "border-arena-border-light hover:border-arena-primary/40"
                }`}
                title={isTaken ? "Already taken" : a}
              >
                <div
                  className="w-full h-full agent-sprite"
                  style={{ backgroundImage: `url('/agents/${a}.webp')` }}
                />
                {isTaken && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <span className="text-white text-xs font-bold bg-black/50 px-1.5 py-0.5 rounded">TAKEN</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* LLM model */}
      <div className="mb-5">
        <LLMSelect value={model} onChange={setModel} label={tm.modelLabel || "Brain (LLM)"} />
        <p className="text-[11px] text-arena-muted mt-1.5">{tm.modelHint || "The AI that powers your agent's moves. Stronger models play better but cost more per move."}</p>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-arena-danger/10 text-arena-danger text-xs font-medium">
          {error}
        </div>
      )}

      {/* Footnote */}
      <p className="text-[11px] text-arena-muted mb-4 flex items-center justify-center gap-1">
        <IconBolt className="w-3 h-3 text-arena-accent" /> {tm.createFootnote}
      </p>

      {/* Submit */}
      <Button
        onClick={handleCreate}
        disabled={submitting || !persona.name.trim()}
        isLoading={submitting}
        className="w-full"
      >
        {submitting ? tm.creating : tm.createButton}
      </Button>

      <p className="text-[10px] text-arena-muted/70 text-center mt-3 font-mono">
        {tm.poweredByPod}
      </p>
    </Modal>
  );
}
