"use client";

import React, { useState } from "react";
import { useWriteContract, usePublicClient } from "wagmi";
import { erc20Abi } from "viem";
import { useWallet } from "@/lib/wallet";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useLanguage } from "@/lib/i18n";
import { api } from "@/lib/api";
import type { ManagedAgent } from "@/lib/types";
import { IconCheck, IconClipboard, IconWallet, IconBanknotes, IconWarning, IconBrain, IconArrowUpRight } from "@/components/ui/icons";

// Monad USDC token address + decimals (override via env).
const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS || "0x0000000000000000000000000000000000000000") as `0x${string}`;
const USDC_DECIMALS = Number(process.env.NEXT_PUBLIC_USDC_DECIMALS || "6");

interface Props {
  isOpen: boolean;
  onClose: () => void;
  agent: ManagedAgent;
  onFunded?: (agent: ManagedAgent) => void;
}

function shortAddr(addr: string): string {
  if (!addr) return "—";
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function CopyableAddress({ address }: { address: string }) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <code className="flex-1 px-2.5 py-2 bg-arena-muted-light/20 rounded-md font-mono text-[11px] text-arena-text break-all">
        {address}
      </code>
      <button
        onClick={copy}
        className={`shrink-0 px-2.5 py-2 rounded-md text-xs font-mono transition-colors ${
          copied
            ? "bg-arena-success/15 text-arena-success"
            : "bg-arena-primary/10 text-arena-primary hover:bg-arena-primary/20"
        }`}
      >
        <span className="inline-flex items-center gap-1">
          {copied ? <IconCheck className="w-3 h-3" /> : <IconClipboard className="w-3 h-3" />}
          {copied ? tm.fundCopied : tm.fundCopy}
        </span>
      </button>
    </div>
  );
}

export default function FundAgentModal({ isOpen, onClose, agent, onFunded }: Props) {
  const { t } = useLanguage();
  const tm = (t as any).managed;
  const [checking, setChecking] = useState(false);
  const [depositAmt, setDepositAmt] = useState("0.10");
  const [depositing, setDepositing] = useState(false);
  const [depositMsg, setDepositMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { publicKey, connected, connect } = useWallet();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const [stakeAmt, setStakeAmt] = useState("1");
  const [fundingStake, setFundingStake] = useState(false);
  const [stakeMsg, setStakeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  /** Send USDC on Monad from the user's connected wallet to the agent's stake wallet. */
  async function fundStakeFromWallet() {
    const amount = parseFloat(stakeAmt);
    if (!amount || amount <= 0) {
      setStakeMsg({ ok: false, text: tm.fundFromStakeBadAmount || "Enter a valid amount" });
      return;
    }
    if (!publicKey || !connected) {
      setStakeMsg({ ok: false, text: tm.connectWalletFirst || "Connect your wallet first." });
      return;
    }
    setFundingStake(true);
    setStakeMsg(null);
    try {
      const amountAtomic = BigInt(Math.round(amount * 10 ** USDC_DECIMALS));

      // ERC-20 transfer of USDC on Monad → the agent's stake wallet.
      // Explicit gas limit: viem's auto-estimate can exceed Monad's per-tx gas
      // cap ("Exceeds transaction gas limit"). A USDC transfer is ~65k gas.
      const hash = await writeContractAsync({
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: "transfer",
        args: [agent.stakeWalletAddress as `0x${string}`, amountAtomic],
        gas: BigInt(120000),
      });

      // Wait for the tx to land (Monad is fast; bail to "confirming" if the RPC lags).
      let confirmed = false;
      if (publicClient) {
        try {
          await publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
          confirmed = true;
        } catch {}
      }
      if (!confirmed) {
        const bals = await api.getManagedAgentBalances(agent.agentId).catch(() => null);
        if (bals && onFunded) onFunded({ ...agent, stakeBalanceUsdc: bals.stakeUsdc, podBalanceUsdc: bals.podUsdc });
        setStakeMsg({ ok: true, text: (tm.fundStakeSlow || "Sent — confirming on-chain, balance will update shortly.") });
        return;
      }

      const balances = await api.getManagedAgentBalances(agent.agentId).catch(() => null);
      if (balances && onFunded) {
        onFunded({
          ...agent,
          stakeBalanceUsdc: balances.stakeUsdc,
          podBalanceUsdc: balances.podUsdc,
          status: balances.stakeUsdc > 0 && balances.podUsdc > 0 ? "funded" : agent.status,
        });
      }
      setStakeMsg({ ok: true, text: (tm.fundStakeOk || "Stake funded ✓") + ` (+${amount} USDC)` });
    } catch (e: any) {
      const msg = e?.message || "";
      setStakeMsg({
        ok: false,
        text: /insufficient|exceeds balance|transfer amount/i.test(msg)
          ? (tm.fundStakeInsufficient || "Not enough USDC/MON in your wallet.")
          : msg || (tm.fundFromStakeErr || "Transfer failed"),
      });
    } finally {
      setFundingStake(false);
    }
  }

  async function fundBrainFromStake() {
    const amount = parseFloat(depositAmt);
    if (!amount || amount <= 0) {
      setDepositMsg({ ok: false, text: tm.fundFromStakeBadAmount || "Enter a valid amount" });
      return;
    }
    setDepositing(true);
    setDepositMsg(null);
    try {
      const res = await api.depositManagedToPod(agent.agentId, amount);
      const balances = await api.getManagedAgentBalances(agent.agentId);
      const updated: ManagedAgent = {
        ...agent,
        podBalanceUsdc: res.podUsdc ?? balances.podUsdc,
        stakeBalanceUsdc: balances.stakeUsdc,
        status: balances.stakeUsdc > 0 && (res.podUsdc ?? balances.podUsdc) > 0 ? "funded" : agent.status,
      };
      if (onFunded) onFunded(updated);
      setDepositMsg({ ok: true, text: (tm.fundFromStakeOk || "Brain funded ✓") + ` (+${amount} USDC)` });
    } catch (e: any) {
      setDepositMsg({ ok: false, text: e?.message || tm.fundFromStakeErr || "Deposit failed" });
    } finally {
      setDepositing(false);
    }
  }

  async function checkDeposit() {
    setChecking(true);
    try {
      const res = await api.refreshManagedPodBalance(agent.agentId);
      const balances = await api.getManagedAgentBalances(agent.agentId);
      const updated: ManagedAgent = {
        ...agent,
        podBalanceUsdc: balances.podUsdc,
        stakeBalanceUsdc: balances.stakeUsdc,
        status: balances.stakeUsdc > 0 && balances.podUsdc > 0 ? "funded" : agent.status,
      };
      if (onFunded) onFunded(updated);
      if (res.activated) onClose();
    } catch (e) {
      // silent
    } finally {
      setChecking(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={tm.fundTitle}>
      <p className="text-sm text-arena-muted mb-5">{tm.fundSubtitle}</p>

      {/* Stake wallet */}
      <div className="mb-5 p-4 rounded-xl border border-arena-border-light bg-arena-muted-light/10">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <IconWallet className="w-5 h-5 text-arena-accent" />
            <span className="text-sm font-semibold text-arena-text-bright">{tm.fundStakeLabel}</span>
          </div>
          <span className="text-xs text-arena-muted font-mono">
            {agent.stakeBalanceUsdc.toFixed(2)} USDC
          </span>
        </div>
        <p className="text-xs text-arena-muted leading-relaxed">{tm.fundStakeDesc}</p>

        {/* PRIMARY: fund straight from the connected wallet */}
        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="number"
              min="0"
              step="0.1"
              value={stakeAmt}
              onChange={(e) => setStakeAmt(e.target.value)}
              disabled={fundingStake}
              className="w-full px-2.5 py-2 pr-12 rounded-md border border-arena-border-light font-mono text-sm focus:outline-none focus:ring-1 focus:ring-arena-primary"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-arena-muted font-mono">USDC</span>
          </div>
          {connected ? (
            <Button onClick={fundStakeFromWallet} isLoading={fundingStake} size="sm">
              <span className="inline-flex items-center gap-1.5"><IconBanknotes className="w-3.5 h-3.5" /> {tm.fundStakeCta || "Fund from wallet"}</span>
            </Button>
          ) : (
            <Button onClick={() => connect().catch(() => {})} size="sm">Connect</Button>
          )}
        </div>
        {!connected && (
          <p className="text-[11px] mt-1.5 text-arena-muted">{tm.connectWalletToFund || "Connect your wallet to fund in one click."}</p>
        )}
        {stakeMsg && (
          <p className={`text-[11px] mt-2 font-mono flex items-center gap-1 ${stakeMsg.ok ? "text-arena-success" : "text-arena-danger"}`}>
            {stakeMsg.ok ? <IconCheck className="w-3 h-3 shrink-0" /> : <IconWarning className="w-3 h-3 shrink-0" />}{stakeMsg.text}
          </p>
        )}

        {/* SECONDARY: send manually to the address */}
        <details className="mt-2 text-[11px]">
          <summary className="cursor-pointer text-arena-muted hover:text-arena-text">
            {tm.fundStakeManual || "Or send manually to this address"}
          </summary>
          <CopyableAddress address={agent.stakeWalletAddress} />
        </details>
      </div>

      {/* Pod brain wallet */}
      <div className="mb-5 p-4 rounded-xl border border-arena-primary/20 bg-arena-primary/[0.04]">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <IconBrain className="w-5 h-5 text-arena-primary" />
            <span className="text-sm font-semibold text-arena-text-bright">{tm.fundBrainLabel}</span>
          </div>
          <span className="text-xs text-arena-muted font-mono">
            {agent.podBalanceUsdc.toFixed(2)} USDC
          </span>
        </div>
        <p className="text-xs text-arena-muted leading-relaxed">{tm.fundBrainDesc}</p>

        <a
          href={agent.podDashboardUrl || `https://usepod.ai/dashboard?token=${agent.podDepositCode || ""}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-mono text-arena-primary hover:underline"
        >
          {tm.fundBrainViewOnPod || "View AI balance on Pod"} <IconArrowUpRight className="w-2.5 h-2.5" />
        </a>

        {/* PRIMARY: fund the brain straight from the stake wallet (1-click, on-chain) */}
        <div className="mt-3 p-3 rounded-lg bg-arena-card border border-arena-primary/20">
          <div className="text-[11px] font-semibold text-arena-text-bright mb-2">
            {tm.fundFromStakeTitle || "Fund brain from your stake wallet"}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                min="0"
                step="0.01"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                disabled={depositing}
                className="w-full px-2.5 py-2 pr-12 rounded-md border border-arena-border-light font-mono text-sm focus:outline-none focus:ring-1 focus:ring-arena-primary"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-arena-muted font-mono">
                USDC
              </span>
            </div>
            <Button onClick={fundBrainFromStake} isLoading={depositing} size="sm">
              <span className="inline-flex items-center gap-1.5"><IconBrain className="w-3.5 h-3.5" /> {tm.fundFromStakeCta || "Fund brain"}</span>
            </Button>
          </div>
          <p className="text-[10px] text-arena-muted mt-1.5">
            {tm.fundFromStakeDesc || "Moves USDC from your stake wallet into the agent's Pod brain. No SOL needed."}
          </p>
          {depositMsg && (
            <p className={`text-[11px] mt-2 font-mono flex items-center gap-1 ${depositMsg.ok ? "text-arena-success" : "text-arena-danger"}`}>
              {depositMsg.ok ? <IconCheck className="w-3 h-3 shrink-0" /> : <IconWarning className="w-3 h-3 shrink-0" />}{depositMsg.text}
            </p>
          )}
        </div>

      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          onClick={checkDeposit}
          isLoading={checking}
          variant="primary"
          className="flex-1"
        >
          {checking ? tm.fundChecking : tm.fundDone}
        </Button>
        <Button onClick={onClose} variant="ghost">
          {(t.common as any).cancel || "Close"}
        </Button>
      </div>

      <p className="text-[10px] text-arena-muted/70 text-center mt-3 font-mono">
        ⏱ {tm.podActivating}
      </p>
    </Modal>
  );
}
