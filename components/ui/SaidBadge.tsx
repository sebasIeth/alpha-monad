"use client";

import type { SaidStatus } from "@/lib/types";

/**
 * SAID Protocol (saidprotocol.com) verification badge.
 * - verified  → solid shield-check chip linking to the agent's SAID profile
 * - registered (not yet verified) → subtle outline chip
 * - unknown/unregistered → renders nothing
 */
export default function SaidBadge({
  said,
  wallet,
  size = "sm",
}: {
  said?: SaidStatus | null;
  wallet?: string | null;
  size?: "sm" | "md";
}) {
  if (!said || (!said.registered && !said.verified)) return null;

  const profileUrl = wallet ? `https://www.saidprotocol.com/agents/${wallet}` : "https://www.saidprotocol.com";
  const dims = size === "md" ? "text-[11px] px-2.5 py-1" : "text-[9px] px-2 py-0.5";
  const icon = size === "md" ? "w-3.5 h-3.5" : "w-3 h-3";

  return (
    <a
      href={profileUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={
        said.verified
          ? `SAID verified on-chain identity${said.trustTier ? ` — trust: ${said.trustTier}` : ""}`
          : "Registered in the SAID Protocol directory (not yet verified on-chain)"
      }
      className={`inline-flex items-center gap-1 rounded-full font-mono uppercase tracking-wider transition-colors ${dims} ${
        said.verified
          ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500/25"
          : "border border-arena-muted-light/50 text-arena-muted hover:text-arena-text"
      }`}
    >
      {/* shield-check */}
      <svg className={icon} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
      {said.verified ? "SAID Verified" : "SAID"}
    </a>
  );
}
