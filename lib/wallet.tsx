"use client";

import { useAccount, useConnect, useDisconnect, useSignMessage } from "wagmi";

/**
 * EVM (Monad) wallet hook — a thin compatibility layer that mirrors the shape
 * the app used with the Solana wallet adapter, so pages need minimal changes.
 *
 * - `publicKey.toBase58()` returns the 0x EVM address (kept for call-site compat).
 * - `signMessageHex(msg)` returns a 0x-hex signature (EIP-191 personal_sign),
 *   which the backend verifies with viem `verifyMessage`.
 */
export function useWallet() {
  const { address, isConnected } = useAccount();
  const { connectAsync, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();

  /**
   * Pick the MetaMask provider explicitly. When Phantom is also installed it
   * hijacks `window.ethereum`, so the generic injected connector ends up on
   * Phantom (and signs via Solana). We prefer the EIP-6963-discovered MetaMask
   * connector; fall back to any injected EVM provider.
   */
  function pickConnector() {
    const isMM = (c: any) =>
      c?.id === "metaMask" ||
      c?.id === "metaMaskSDK" ||
      /metamask/i.test(c?.name || "") ||
      /metamask/i.test(c?.id || "");
    return (
      connectors.find(isMM) ||
      connectors.find((c: any) => c.type === "injected") ||
      connectors[0]
    );
  }

  return {
    address: address as `0x${string}` | undefined,
    connected: isConnected,
    publicKey: address
      ? { toBase58: () => address as string, toString: () => address as string }
      : null,
    connect: async () => {
      const connector = pickConnector();
      if (!connector) throw new Error("No EVM wallet found. Install MetaMask.");
      await connectAsync({ connector });
    },
    disconnect,
    /** EIP-191 sign — returns a 0x hex signature. */
    signMessageHex: (message: string) => signMessageAsync({ message }),
    /**
     * Solana-adapter compat stub. Direct browser-wallet staking (human play /
     * betting / withdraw) is not yet wired for Monad — the managed-agent flow
     * (custodial + relayer) is the supported path. Throws if invoked.
     */
    signTransaction: async (_tx?: unknown): Promise<any> => {
      throw new Error("Direct wallet staking is not available on Monad yet — use a managed agent.");
    },
  };
}

/** Solana-adapter `useConnection` compat stub (no Solana connection on Monad). */
export function useConnection(): { connection: any } {
  const err = () => {
    throw new Error("On-chain action not available on Monad yet — use a managed agent.");
  };
  // A Proxy so any `.method(...)` access throws the same friendly error when invoked.
  const connection = new Proxy({}, { get: () => err });
  return { connection };
}
