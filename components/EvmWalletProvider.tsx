"use client";

import { ReactNode, useState } from "react";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { defineChain } from "viem";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** Monad chain. Testnet by default; override via NEXT_PUBLIC_* env. */
const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "10143");
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://testnet-rpc.monad.xyz";

export const monadChain = defineChain({
  id: CHAIN_ID,
  name: CHAIN_ID === 143 ? "Monad" : "Monad Testnet",
  nativeCurrency: { name: "Monad", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: {
    default: {
      name: "MonadExplorer",
      url: CHAIN_ID === 143 ? "https://monadexplorer.com" : "https://testnet.monadexplorer.com",
    },
  },
  testnet: CHAIN_ID !== 143,
});

export const wagmiConfig = createConfig({
  chains: [monadChain],
  // Target MetaMask specifically (via EIP-6963) so Phantom can't hijack
  // window.ethereum and route signing to Solana. Generic injected stays as a
  // fallback for other EVM wallets (Rabby, Coinbase, etc.).
  connectors: [injected({ target: "metaMask" }), injected()],
  // EIP-6963 multi-wallet discovery (default true) lets us pick the real
  // MetaMask provider even when several wallets are installed.
  multiInjectedProviderDiscovery: true,
  transports: { [monadChain.id]: http(RPC_URL) },
  ssr: true,
});

export default function EvmWalletProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
