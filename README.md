# Solana Wallet Receipt

A lightweight web app that generates instant, verifiable on-chain balance and market valuation receipts for any Solana wallet address in USD or PHP, complete with a scannable QR verification code and PNG receipt export.

## Live Demo
https://solana-receipt.vercel.app

## Features
- Live On-Chain Balance: Fetches real-time SOL balance directly from Solana RPC.
- Market Valuation (USD & PHP): Uses CoinGecko API for live SOL price and currency conversion.
- QR Verification Code: Generates a dynamic QR code linking directly to the verifiable wallet receipt.
- One-Click PNG Export: Downloadable receipt card (html-to-image) ready for sharing or record-keeping.

## Tech Stack
- Next.js (App Router) & TypeScript
- Tailwind CSS
- Solana Web3 / JSON-RPC
- CoinGecko API
