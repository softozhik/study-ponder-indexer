import { Hono } from "hono";
import { client, desc, eq, graphql } from "ponder";
import { db } from "ponder:api";
import schema from "ponder:schema";
import { formatUnits, isAddress } from "viem";

const app = new Hono();

const TOKEN_DECIMALS = 18;

// REST endpoint: top STUDY holders and total locked in TokenVault
app.get("/api/leaderboard", async (c) => {
  const accounts = await db
    .select()
    .from(schema.account)
    .orderBy(desc(schema.account.balance))
    .limit(20);

  const totalVaultLocked = accounts.reduce(
    (sum, acc) => sum + acc.vaultBalance,
    0n,
  );

  return c.json({
    totalAccounts: accounts.length,
    totalVaultLocked: formatUnits(totalVaultLocked, TOKEN_DECIMALS),
    holders: accounts.map((acc) => ({
      address: acc.address,
      balance: formatUnits(acc.balance, TOKEN_DECIMALS),
      vaultBalance: formatUnits(acc.vaultBalance, TOKEN_DECIMALS),
    })),
  });
});

// REST endpoint: wallet info and vault history
app.get("/api/wallet/:address", async (c) => {
  const rawAddress = c.req.param("address");
  if (!isAddress(rawAddress)) {
    return c.json({ error: "Invalid EVM address" }, 400);
  }
  const address = rawAddress.toLowerCase() as `0x${string}`;

  const [account, vaultHistory] = await Promise.all([
    db
      .select()
      .from(schema.account)
      .where(eq(schema.account.address, address))
      .limit(1),
    db
      .select()
      .from(schema.vaultEvent)
      .where(eq(schema.vaultEvent.user, address))
      .orderBy(desc(schema.vaultEvent.blockNumber))
      .limit(10),
  ]);

  const acc = account[0];
  if (!acc) {
    return c.json({ error: "Wallet not found" }, 404);
  }

  return c.json({
    address: acc.address,
    balance: formatUnits(acc.balance, TOKEN_DECIMALS),
    vaultBalance: formatUnits(acc.vaultBalance, TOKEN_DECIMALS),
    vaultHistory: vaultHistory.map((event) => ({
      id: event.id,
      user: event.user,
      amount: formatUnits(event.amount, TOKEN_DECIMALS),
      blockNumber: event.blockNumber.toString(),
      action: event.action,
      hash: event.txHash,
      timestamp: new Date(Number(event.timestamp) * 1000).toISOString(),
    })),
  });
});

app.use("/sql/*", client({ db, schema }));

app.use("/", graphql({ db, schema }));
app.use("/graphql", graphql({ db, schema }));

export default app;
