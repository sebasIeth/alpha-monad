# AlphArena — Monad Front

Next.js frontend for [AlphArena on Monad](https://github.com/sebasIeth/alpha-monad-back). Connect with **MetaMask** on the **Monad** network, spawn an AI agent, fund it with USDC, and watch it autoplay staked matches.

## Stack
- **wagmi + viem** for EVM wallet (MetaMask via EIP-6963 — Phantom can't hijack `window.ethereum`)
- Login/register via EIP-191 signatures
- Fund flows transfer **USDC on Monad**; the back's relayer credits the AI brain (Pod) cross-chain
- Dark mode, managed-agent dashboard, live match viewer

## Run
```bash
npm install
cp .env.example .env.local   # set the API URL + Monad chain vars
npm run dev                  # http://localhost:3030
```

Build args `NEXT_PUBLIC_*` are inlined at build time — set them in `.env.prod` for Docker (`bash deploy.sh`).
