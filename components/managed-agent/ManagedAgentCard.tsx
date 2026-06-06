"use client";

import React, { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { useLanguage } from "@/lib/i18n";
import { api } from "@/lib/api";
import type { ManagedAgent } from "@/lib/types";
import CreateAgentModal from "./CreateAgentModal";
import FundAgentModal from "./FundAgentModal";
import { personaSpriteUrl } from "@/lib/persona-generator";
import { modelLabel } from "@/lib/llm-models";
import { LLMMenu } from "./LLMSelect";
import { IconRobot, IconSparkles, IconWarning, IconCheck, IconWallet, IconTrash, IconBrain, IconRefresh, IconBolt } from "@/components/ui/icons";
import SaidBadge from "@/components/ui/SaidBadge";

type State = "draft" | "ready" | "queued" | "in-match";

function stateOf(agent: ManagedAgent): State {
  if (agent.status === "in_match") return "in-match";
  if (agent.status === "queued") return "queued";
  // Ready = stake funded on-chain AND Pod brain has live balance.
  if (agent.stakeBalanceUsdc > 0 && agent.podBalanceUsdc > 0) return "ready";
  return "draft";
}

/* ─────────────────────────────────────────────────────────────
   SECTION: manages the list of the user's managed agents.
   Users can own several; the create CTA stays available always.
   ───────────────────────────────────────────────────────────── */
export default function ManagedAgentCard() {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const [agents, setAgents] = useState<ManagedAgent[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    api.getManagedAgents()
      .then(setAgents)
      .catch(() => setAgents([]))
      .finally(() => setLoading(false));
  }, []);

  function updateAgent(updated: ManagedAgent) {
    setAgents((prev) => (prev || []).map((a) => (a.agentId === updated.agentId ? updated : a)));
  }
  function removeAgent(agentId: string) {
    setAgents((prev) => (prev || []).filter((a) => a.agentId !== agentId));
  }
  function addAgent(a: ManagedAgent) {
    setAgents((prev) => [a, ...(prev || [])]);
  }

  if (loading) {
    return (
      <div className="dash-glass-card rounded-2xl p-6 animate-pulse mb-8">
        <div className="h-5 w-32 bg-arena-muted-light/30 rounded mb-3" />
        <div className="h-3 w-64 bg-arena-muted-light/20 rounded" />
      </div>
    );
  }

  const list = agents || [];

  // No agents yet → onboarding hero.
  if (list.length === 0) {
    return (
      <>
        <div className="relative overflow-hidden rounded-2xl border border-arena-primary/20 bg-gradient-to-br from-arena-primary/[0.06] via-arena-card to-arena-accent/[0.04] p-6 sm:p-8 mb-8 opacity-0 animate-fade-up">
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-arena-primary/[0.06] blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-arena-accent/[0.04] blur-3xl pointer-events-none" />
          <div className="relative">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="shrink-0 animate-float text-arena-primary"><IconRobot className="w-16 h-16 sm:w-20 sm:h-20" /></div>
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-arena-primary/10 text-[10px] font-mono uppercase tracking-wider text-arena-primary mb-2">
                  <IconSparkles className="w-3 h-3" /> New
                </div>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-arena-text-bright leading-tight mb-2">
                  {tm.heroTitle}
                </h2>
                <p className="text-arena-muted text-sm sm:text-base leading-relaxed max-w-md mb-4">
                  {tm.heroSubtitle}
                </p>
                <div className="flex items-center gap-3 flex-wrap">
                  <Button onClick={() => setCreateOpen(true)} size="lg">
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                      </svg>
                      {tm.heroCta}
                    </span>
                  </Button>
                  <span className="text-[11px] text-arena-muted font-mono inline-flex items-center gap-1"><IconBolt className="w-3 h-3 text-arena-accent" /> {tm.noLlmKeyNeeded}</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-arena-border-light/40">
              <Step num="1" label={tm.stepCreate} highlight />
              <Step num="2" label={tm.stepFund} />
              <Step num="3" label={tm.stepPlay} />
            </div>
          </div>
        </div>
        <CreateAgentModal isOpen={createOpen} onClose={() => setCreateOpen(false)} onCreated={addAgent} />
      </>
    );
  }

  // One card per agent + a "create another" button.
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm uppercase tracking-wider font-mono text-arena-muted">
          {tm.yourAgents || "Your agents"} ({list.length})
        </h2>
        <Button onClick={() => setCreateOpen(true)} size="sm" variant="ghost">
          <span className="flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-arena-primary/15 text-arena-primary text-[12px] leading-none font-bold">+</span>
            {tm.createAnother || "Create another"}
          </span>
        </Button>
      </div>

      <div className="space-y-4">
        {list.map((a) => (
          <AgentRow
            key={a.agentId}
            agent={a}
            onChange={updateAgent}
            onDeleted={removeAgent}
          />
        ))}
      </div>

      <CreateAgentModal isOpen={createOpen} onClose={() => setCreateOpen(false)} onCreated={addAgent} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   ROW: a single managed agent (draft / ready / in-match).
   Owns its own per-agent state and scopes every API call to its id.
   ───────────────────────────────────────────────────────────── */
function AgentRow({
  agent,
  onChange,
  onDeleted,
}: {
  agent: ManagedAgent;
  onChange: (a: ManagedAgent) => void;
  onDeleted: (id: string) => void;
}) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const [fundOpen, setFundOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [joining, setJoining] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [togglingAuto, setTogglingAuto] = useState(false);
  const [changingModel, setChangingModel] = useState(false);
  const [playMsg, setPlayMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saidBusy, setSaidBusy] = useState(false);
  const [saidFee, setSaidFee] = useState<number | null>(null);

  // Quote the dynamic SAID verification price for the button label.
  useEffect(() => {
    if (agent.said?.verified) return;
    api.getSaidFee().then((r) => setSaidFee(r.feeUsdc)).catch(() => {});
  }, [agent.said?.verified]);

  const state = stateOf(agent);

  /** Self-service: register this agent's identity on-chain with SAID Protocol. */
  async function handleSaidRegister() {
    if (saidBusy) return;
    setSaidBusy(true);
    setPlayMsg(null);
    try {
      const res = await api.registerAgentSaid(agent.agentId);
      if (res.ok) {
        // Reflect the USDC fee + new SAID state right away
        const bals = await api.getManagedAgentBalances(agent.agentId).catch(() => null);
        onChange({
          ...agent,
          ...(bals ? { stakeBalanceUsdc: bals.stakeUsdc, podBalanceUsdc: bals.podUsdc } : {}),
          said: { registered: true, verified: true, trustTier: agent.said?.trustTier ?? null, trustScore: agent.said?.trustScore ?? null },
        });
        const fee = (res as any).feeChargedUsdc;
        setPlayMsg({ ok: true, text: (tm.saidRegistered || "Identity registered on SAID Protocol") + (fee ? ` (−${fee} USDC)` : "") });
      } else {
        setPlayMsg({ ok: false, text: res.message || "SAID registration failed" });
      }
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || "SAID registration failed" });
    } finally {
      setSaidBusy(false);
    }
  }

  /** Re-read the agent's live balances (stake on-chain + Pod credit) on demand. */
  async function handleRefreshBalances() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const bals = await api.getManagedAgentBalances(agent.agentId);
      onChange({ ...agent, stakeBalanceUsdc: bals.stakeUsdc, podBalanceUsdc: bals.podUsdc });
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || "Could not refresh balances" });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleChangeModel(model: string) {
    if (changingModel || model === agent.model) return;
    setChangingModel(true);
    try {
      await api.setManagedModel(agent.agentId, model);
      onChange({ ...agent, model });
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || "Could not change model" });
    } finally {
      setChangingModel(false);
    }
  }

  async function handleToggleAutoplay() {
    if (togglingAuto) return;
    const next = !agent.autoPlay;
    setTogglingAuto(true);
    try {
      const res = await api.setManagedAutoplay(next, agent.agentId);
      // If turning autoplay off pulled the agent out of the queue, reflect it (+ refresh balance).
      if (res?.leftQueue) {
        const bals = await api.getManagedAgentBalances(agent.agentId).catch(() => null);
        onChange({
          ...agent,
          autoPlay: next,
          status: "funded",
          ...(bals ? { stakeBalanceUsdc: bals.stakeUsdc, podBalanceUsdc: bals.podUsdc } : {}),
        });
      } else {
        onChange({ ...agent, autoPlay: next });
      }
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || "Could not toggle autoplay" });
    } finally {
      setTogglingAuto(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setPlayMsg(null);
    try {
      await api.cancelManagedMatch(agent.agentId);
      const balances = await api.getManagedAgentBalances(agent.agentId).catch(() => null);
      onChange({
        ...agent,
        status: "funded",
        ...(balances ? { stakeBalanceUsdc: balances.stakeUsdc, podBalanceUsdc: balances.podUsdc } : {}),
      });
      setPlayMsg({ ok: true, text: tm.cancelQueued || "Left the queue — stake refunded" });
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || "Could not cancel" });
    } finally {
      setCancelling(false);
    }
  }

  async function handlePlay() {
    setJoining(true);
    setPlayMsg(null);
    try {
      const res = await api.joinManagedMatch("any", agent.agentId);
      onChange({ ...agent, status: "in_match" });
      setPlayMsg({ ok: true, text: (tm.playQueued || "In queue — waiting for an opponent") + ` (${res.stakeAmount} USDC)` });
    } catch (e: any) {
      setPlayMsg({ ok: false, text: e?.message || tm.playFailed || "Could not join" });
    } finally {
      setJoining(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteManagedAgent(agent.agentId);
      setConfirmDelete(false);
      onDeleted(agent.agentId);
    } catch (e) {
      // leave the card; user can retry
    } finally {
      setDeleting(false);
    }
  }

  const vibeDesc = (tm as any)[`vibe${agent.persona.vibe.charAt(0).toUpperCase() + agent.persona.vibe.slice(1)}Desc`];

  return (
    <>
      {/* DRAFT — needs funding */}
      {state === "draft" && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-arena-accent/10 via-arena-card to-arena-accent/5 p-5 sm:p-6 opacity-0 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <AvatarBadge avatar={agent.persona.avatar} name={agent.persona.name} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-lg sm:text-xl font-display font-bold text-arena-text-bright">{agent.persona.name}</h3>
                <SaidBadge said={agent.said} wallet={agent.stakeWalletAddress} />
                <span className="text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 inline-flex items-center gap-1"><IconWarning className="w-3 h-3" /> {tm.statusDraft}</span>
                <ModelSelect value={agent.model} busy={changingModel} onChange={handleChangeModel} />
              </div>
              <p className="text-xs text-arena-muted mb-3">{vibeDesc}</p>
              <div className="flex gap-2 flex-wrap">
                <Button onClick={() => setFundOpen(true)} size="sm"><span className="inline-flex items-center gap-1.5"><IconWallet className="w-3.5 h-3.5" /> {tm.fundCta}</span></Button>
                <Button onClick={() => setConfirmDelete(true)} size="sm" variant="ghost"><span className="inline-flex items-center gap-1.5"><IconTrash className="w-3.5 h-3.5" /> {tm.deleteCta}</span></Button>
                {!agent.said?.verified && (
                  <Button onClick={handleSaidRegister} isLoading={saidBusy} size="sm" variant="ghost" title={tm.saidPerk || "Verified agents earn 5% ALPHA cashback on every win"}>
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
                      {(tm.saidVerifyCta || "Verify your agent") + (saidFee ? ` · ${saidFee} USDC` : "")}
                      <span className="text-[9px] font-mono px-1.5 py-px rounded-full bg-arena-accent/15 text-arena-accent normal-case">+5% $ALPHA</span>
                    </span>
                  </Button>
                )}
              </div>
              {playMsg && (
                <p className={`text-[11px] mt-2 font-mono flex items-center gap-1 ${playMsg.ok ? "text-arena-success" : "text-arena-danger"}`}>
                  {playMsg.ok ? <IconCheck className="w-3 h-3 shrink-0" /> : <IconWarning className="w-3 h-3 shrink-0" />}{playMsg.text}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-3 mt-5 pt-4 border-t border-arena-border-light/40">
            <BalanceBlock icon={<IconWallet className="w-5 h-5 text-arena-accent" />} label={tm.balanceStake} amount={agent.stakeBalanceUsdc} />
            <BalanceBlock icon={<IconBrain className="w-5 h-5 text-arena-primary" />} label={tm.balanceBrain} amount={agent.podBalanceUsdc} />
            <button
              type="button"
              onClick={handleRefreshBalances}
              disabled={refreshing}
              title={tm.refreshBalances || "Refresh balances"}
              className="self-center justify-self-end inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-arena-muted hover:text-arena-primary hover:bg-arena-primary/5 transition-colors disabled:opacity-50"
            >
              <IconRefresh className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {tm.refresh || "Refresh"}
            </button>
          </div>
        </div>
      )}

      {/* READY — can play */}
      {state === "ready" && (
        <div className="relative overflow-hidden rounded-2xl border border-arena-success/25 bg-gradient-to-br from-arena-success/[0.06] via-arena-card to-arena-primary/[0.04] p-5 sm:p-6 opacity-0 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <AvatarBadge avatar={agent.persona.avatar} name={agent.persona.name} status="ready" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-lg sm:text-xl font-display font-bold text-arena-text-bright">{agent.persona.name}</h3>
                <SaidBadge said={agent.said} wallet={agent.stakeWalletAddress} />
                <span className="text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-full bg-arena-success/15 text-arena-success inline-flex items-center gap-1"><IconCheck className="w-3 h-3" /> {tm.statusFunded}</span>
                <span className="text-[11px] text-arena-muted font-mono">ELO {agent.elo}</span>
                <ModelSelect value={agent.model} busy={changingModel} onChange={handleChangeModel} />
              </div>
              <p className="text-xs text-arena-muted mb-3">{vibeDesc}</p>
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" onClick={handlePlay} isLoading={joining}><span className="inline-flex items-center gap-1.5"><svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .86.95 1.38 1.68.92l10.6-6.86a1.1 1.1 0 000-1.84L9.68 4.22A1.1 1.1 0 008 5.14z"/></svg> {tm.playCta}</span></Button>
                <Button onClick={() => setFundOpen(true)} size="sm" variant="ghost"><span className="inline-flex items-center gap-1.5"><IconWallet className="w-3.5 h-3.5" /> {tm.fundCta}</span></Button>
                <Button onClick={() => setConfirmDelete(true)} size="sm" variant="ghost"><span className="inline-flex items-center gap-1.5"><IconTrash className="w-3.5 h-3.5" /> {tm.deleteCta}</span></Button>
                {!agent.said?.verified && (
                  <Button onClick={handleSaidRegister} isLoading={saidBusy} size="sm" variant="ghost" title={tm.saidPerk || "Verified agents earn 5% ALPHA cashback on every win"}>
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>
                      {(tm.saidVerifyCta || "Verify your agent") + (saidFee ? ` · ${saidFee} USDC` : "")}
                      <span className="text-[9px] font-mono px-1.5 py-px rounded-full bg-arena-accent/15 text-arena-accent normal-case">+5% $ALPHA</span>
                    </span>
                  </Button>
                )}
              </div>
              {playMsg && (
                <p className={`text-[11px] mt-2 font-mono flex items-center gap-1 ${playMsg.ok ? "text-arena-success" : "text-arena-danger"}`}>
                  {playMsg.ok ? <IconCheck className="w-3 h-3 shrink-0" /> : <IconWarning className="w-3 h-3 shrink-0" />}{playMsg.text}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-3 mt-5 pt-4 border-t border-arena-border-light/40">
            <BalanceBlock icon={<IconWallet className="w-5 h-5 text-arena-accent" />} label={tm.balanceStake} amount={agent.stakeBalanceUsdc} />
            <BalanceBlock icon={<IconBrain className="w-5 h-5 text-arena-primary" />} label={tm.balanceBrain} amount={agent.podBalanceUsdc} />
            <button
              type="button"
              onClick={handleRefreshBalances}
              disabled={refreshing}
              title={tm.refreshBalances || "Refresh balances"}
              className="self-center justify-self-end inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-arena-muted hover:text-arena-primary hover:bg-arena-primary/5 transition-colors disabled:opacity-50"
            >
              <IconRefresh className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {tm.refresh || "Refresh"}
            </button>
          </div>
          <AutoplayToggle on={!!agent.autoPlay} busy={togglingAuto} onToggle={handleToggleAutoplay} label={tm.autoplayLabel} desc={tm.autoplayDesc} />
        </div>
      )}

      {/* QUEUED (waiting) / IN MATCH (playing) */}
      {(state === "in-match" || state === "queued") && (
        <div className="relative overflow-hidden rounded-2xl border border-arena-primary/25 bg-gradient-to-br from-arena-primary/[0.08] via-arena-card to-arena-primary/[0.04] p-5 sm:p-6 opacity-0 animate-fade-up">
          <div className="flex items-center gap-4">
            <AvatarBadge avatar={agent.persona.avatar} name={agent.persona.name} status="in-match" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="text-lg font-display font-bold text-arena-text-bright">{agent.persona.name}</h3>
                <SaidBadge said={agent.said} wallet={agent.stakeWalletAddress} />
                <span className="text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-full bg-arena-primary/15 text-arena-primary inline-flex items-center gap-1">
                  <span className="relative w-1.5 h-1.5">
                    <span className="absolute inset-0 rounded-full bg-arena-primary animate-ping opacity-60" />
                    <span className="absolute inset-0 rounded-full bg-arena-primary" />
                  </span>
                  {state === "queued" ? (tm.statusQueued || "In queue — waiting") : tm.statusInMatch}
                </span>
              </div>
              <div className="flex gap-2 mt-2 flex-wrap">
                {state === "in-match" && agent.currentMatchId && (
                  <a
                    href={`/matches/${agent.currentMatchId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-arena-success/10 text-arena-success text-sm font-semibold hover:bg-arena-success/20 transition-colors"
                  >
                    <span className="relative w-2 h-2 rounded-full bg-arena-success live-dot" />
                    {tm.watchLive || "Watch live"}
                  </a>
                )}
                <Button onClick={() => setFundOpen(true)} size="sm" variant="ghost"><span className="inline-flex items-center gap-1.5"><IconWallet className="w-3.5 h-3.5" /> {tm.fundCta}</span></Button>
                {state === "queued" && (
                  <Button onClick={handleCancel} isLoading={cancelling} size="sm" variant="ghost">✕ {tm.cancelQueueCta}</Button>
                )}
              </div>
              {playMsg && (
                <p className={`text-[11px] mt-2 font-mono flex items-center gap-1 ${playMsg.ok ? "text-arena-success" : "text-arena-danger"}`}>
                  {playMsg.ok ? <IconCheck className="w-3 h-3 shrink-0" /> : <IconWarning className="w-3 h-3 shrink-0" />}{playMsg.text}
                </p>
              )}
              <div className="grid grid-cols-[1fr_1fr_auto] gap-3 mt-4 pt-3 border-t border-arena-border-light/40">
                <BalanceBlock icon={<IconWallet className="w-5 h-5 text-arena-accent" />} label={tm.balanceStake} amount={agent.stakeBalanceUsdc} />
                <BalanceBlock icon={<IconBrain className="w-5 h-5 text-arena-primary" />} label={tm.balanceBrain} amount={agent.podBalanceUsdc} />
                <button
                  type="button"
                  onClick={handleRefreshBalances}
                  disabled={refreshing}
                  title={tm.refreshBalances || "Refresh balances"}
                  className="self-center justify-self-end inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-arena-muted hover:text-arena-primary hover:bg-arena-primary/5 transition-colors disabled:opacity-50"
                >
                  <IconRefresh className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                  {tm.refresh || "Refresh"}
                </button>
              </div>
              <AutoplayToggle on={!!agent.autoPlay} busy={togglingAuto} onToggle={handleToggleAutoplay} label={tm.autoplayLabel} desc={tm.autoplayDesc} />
            </div>
          </div>
        </div>
      )}

      <FundAgentModal isOpen={fundOpen} onClose={() => setFundOpen(false)} agent={agent} onFunded={onChange} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => !deleting && setConfirmDelete(false)} />
          <div className="relative bg-arena-card rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl ring-1 ring-black/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-arena-danger/10 flex items-center justify-center text-arena-danger"><IconWarning className="w-5 h-5" /></div>
              <h3 className="text-lg font-display font-bold text-arena-text-bright">{tm.deleteConfirmTitle}</h3>
            </div>
            <p className="text-sm text-arena-muted leading-relaxed mb-5">{tm.deleteConfirmBody}</p>
            <div className="p-3 rounded-lg bg-arena-muted-light/15 mb-5">
              <div className="text-[10px] uppercase tracking-wider font-mono text-arena-muted mb-1">Agent</div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-md overflow-hidden agent-sprite shrink-0" style={{ backgroundImage: `url('${personaSpriteUrl(agent.persona)}')` }} />
                <span className="font-semibold text-arena-text-bright">{agent.persona.name}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleDelete} variant="danger" isLoading={deleting} className="flex-1">
                {deleting ? tm.deleting : tm.deleteConfirmButton}
              </Button>
              <Button onClick={() => setConfirmDelete(false)} variant="ghost" disabled={deleting}>
                {(t.common as any).cancel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Inline LLM picker shown on the agent card. Custom dropdown (not a native <select>)
 * so the menu opens BELOW the chip instead of covering it.
 */
function ModelSelect({ value, busy, onChange }: { value?: string; busy: boolean; onChange: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        disabled={busy}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1 pl-2 pr-1.5 py-0.5 rounded-full bg-arena-primary/10 text-arena-primary text-[10px] font-mono hover:bg-arena-primary/15 focus:outline-none ${busy ? "opacity-50" : ""}`}
        title="Change LLM"
      >
        <IconBrain className="w-3 h-3" /> {modelLabel(value)} <span className="text-[8px]">▾</span>
      </button>
      {open && (
        <LLMMenu
          selectedId={value || "claude-haiku-4-5"}
          onPick={(id) => { setOpen(false); onChange(id); }}
          className="absolute left-0 top-full mt-1 z-50 w-60"
        />
      )}
    </span>
  );
}

function Step({ num, label, highlight = false }: { num: string; label: string; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold font-mono ${
        highlight ? "bg-arena-primary text-white" : "bg-arena-muted-light/30 text-arena-muted"
      }`}>
        {num}
      </span>
      <span className="text-xs text-arena-text font-medium truncate">{label}</span>
    </div>
  );
}

function AvatarBadge({ avatar, name, status }: { avatar: string; name?: string; status?: "ready" | "in-match" }) {
  const sprite = personaSpriteUrl({ avatar, name });
  return (
    <div className="relative shrink-0">
      <div
        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-arena-border-light/60 shadow-sm overflow-hidden agent-sprite"
        style={{ backgroundImage: `url('${sprite}')` }}
      />
      {status === "ready" && (
        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-arena-success border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">✓</span>
      )}
      {status === "in-match" && (
        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-arena-primary border-2 border-white animate-pulse" />
      )}
    </div>
  );
}

/** Quick-access switch to turn autonomous play on/off (default OFF). */
function AutoplayToggle({
  on,
  busy,
  onToggle,
  label,
  desc,
}: {
  on: boolean;
  busy: boolean;
  onToggle: () => void;
  label?: string;
  desc?: string;
}) {
  return (
    <div className="mt-4 pt-3 border-t border-arena-border-light/40">
      <div className="flex items-center gap-2.5">
        <span className="text-sm font-semibold text-arena-text-bright flex items-center gap-1.5">
          <IconRefresh className="w-3.5 h-3.5" /> {label || "Autoplay"}
          {on && (
            <span className="text-[9px] uppercase tracking-wider font-mono px-1.5 py-0.5 rounded-full bg-arena-success/15 text-arena-success">live</span>
          )}
        </span>
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          aria-pressed={on}
          className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${on ? "bg-arena-success" : "bg-arena-muted-light/50"} ${busy ? "opacity-50" : ""}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-arena-card shadow transition-transform ${on ? "translate-x-5" : ""}`} />
        </button>
      </div>
      <p className="text-[11px] text-arena-muted leading-snug mt-1">{desc || "Agent auto-joins matches on its own."}</p>
    </div>
  );
}

function BalanceBlock({ icon, label, amount }: { icon: React.ReactNode; label: string; amount: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider font-mono text-arena-muted">{label}</div>
        <div className="text-sm font-mono font-bold text-arena-text-bright tabular-nums">
          {amount.toFixed(2)} <span className="text-[10px] text-arena-muted font-normal">USDC</span>
        </div>
      </div>
    </div>
  );
}
