# StudyToken & TokenVault EVM Indexer (Ponder)

A real-time EVM blockchain indexer and API backend built with **Ponder**, **Hono**, **TypeScript**, and **viem** for indexing ERC-20 transfers and DeFi vault activity on **Ethereum Sepolia**.

Related repositories:
- Smart contracts (Foundry): [softozhik/solidity-foundry](https://github.com/softozhik/solidity-foundry)
- Telegram monitor & DeFi scripts: [softozhik/study-viem-bot](https://github.com/softozhik/study-viem-bot)

## Features

- **Historical Backfill & Live Sync:** Indexes `StudyToken` (`Transfer`) and `TokenVault` (`Deposit`, `Withdraw`) events from deployment blocks on Ethereum Sepolia with embedded **PGlite** storage in local dev.
- **Derived On-Chain State:** Maintains an `account` table via atomic `onConflictDoUpdate` upserts to track each wallet's live `STUDY` balance and `TokenVault` deposit balance.
- **Auto-Generated GraphQL API:** Query accounts, transfers, and vault actions with sorting, pagination, and `where` filtering at `/graphql` and `/`.
- **Custom REST API (Hono + Drizzle ORM):**
  - `GET /api/leaderboard`: Top `STUDY` holders and total tokens locked in `TokenVault`, formatted into human-readable decimals.
  - `GET /api/wallet/:address`: Validates EVM address (`400` on invalid input, `404` if unseen), fetches account state and recent vault history in parallel (`Promise.all`), and returns ISO-8601 UTC timestamps.
- **RPC Resilience:** Configured with Ponder `rateLimit`, `ethGetLogsBlockRange`, and `pollingInterval` to fit free-tier RPC credit limits cleanly.

## Indexed Contracts (Ethereum Sepolia)

- **StudyToken (ERC-20):** `0x209D6d1050D5F400dC020fCeed1E72741015da66` (from block `11929990`)
- **TokenVault:** `0x4Ede20c6cbeb9Ea5751a3346849559A27d574da2` (from block `12275900`)

## Project Structure

```text
├── abis/
│   ├── StudyTokenAbi.ts   # Human-readable ABI for StudyToken events
│   └── TokenVaultAbi.ts   # Human-readable ABI for TokenVault events
├── src/
│   ├── index.ts           # Ponder event handlers (Transfer, Deposit, Withdraw)
│   └── api/
│       └── index.ts       # Hono REST endpoints + Ponder GraphQL & SQL middleware
├── ponder.config.ts       # Sepolia RPC, rate limits, contract addresses & start blocks
└── ponder.schema.ts       # Database schema (account, transfer_event, vault_event)
```

## API Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /graphql` | GraphiQL explorer & GraphQL API |
| `GET /api/leaderboard` | Top 20 `STUDY` holders + total locked in `TokenVault` |
| `GET /api/wallet/:address` | Wallet `STUDY` balance, vault balance & recent vault actions |
| `POST /sql/*` | Ponder SQL-over-HTTP client endpoint |

### Example GraphQL Query

```graphql
query StudyOverview {
  accounts(orderBy: "balance", orderDirection: "desc", limit: 10) {
    items {
      address
      balance
      vaultBalance
    }
  }
  vaultEvents(orderBy: "blockNumber", orderDirection: "desc", limit: 10) {
    items {
      action
      user
      amount
      blockNumber
      txHash
    }
  }
}
```

## Quick Start

1. **Install dependencies (requires Node.js >= 22.12):**
   ```bash
   npm install
   ```

2. **Configure Sepolia RPC URL:**
   ```bash
   cp .env.local.example .env.local
   ```
   Set `PONDER_RPC_URL_11155111` in `.env.local` (e.g., an Infura Sepolia HTTPS endpoint).

3. **Generate types & typecheck:**
   ```bash
   npm run codegen
   npm run typecheck
   ```

4. **Start local indexing & API server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:42069/graphql` or `http://localhost:42069/api/leaderboard`.