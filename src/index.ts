import { ponder } from "ponder:registry";
import { account, transferEvent, vaultEvent } from "ponder:schema";
import { zeroAddress } from "viem";

ponder.on("StudyToken:Transfer", async ({ event, context }) => {
  // Store raw transfer event
  await context.db.insert(transferEvent).values({
    id: event.id,
    from: event.args.from,
    to: event.args.to,
    amount: event.args.value,
    blockNumber: event.block.number,
    timestamp: event.block.timestamp,
    txHash: event.transaction.hash,
  });

  // Deduct from sender unless this is a mint from zeroAddress
  if (event.args.from !== zeroAddress) {
    await context.db
      .insert(account)
      .values({
        address: event.args.from,
        balance: -event.args.value,
        vaultBalance: 0n,
        updatedAt: event.block.timestamp,
      })
      .onConflictDoUpdate((row) => ({
        balance: row.balance - event.args.value,
        updatedAt: event.block.timestamp,
      }));
  }

  // Credit recipient unless this is a burn to zeroAddress
  if (event.args.to !== zeroAddress) {
    await context.db
      .insert(account)
      .values({
        address: event.args.to,
        balance: event.args.value,
        vaultBalance: 0n,
        updatedAt: event.block.timestamp,
      })
      .onConflictDoUpdate((row) => ({
        balance: row.balance + event.args.value,
        updatedAt: event.block.timestamp,
      }));
  }
});

ponder.on("TokenVault:Deposit", async ({ event, context }) => {
  await context.db.insert(vaultEvent).values({
    id: event.id,
    user: event.args.user,
    action: "DEPOSIT",
    amount: event.args.amount,
    blockNumber: event.block.number,
    timestamp: event.block.timestamp,
    txHash: event.transaction.hash,
  });

  await context.db
    .insert(account)
    .values({
      address: event.args.user,
      balance: 0n,
      vaultBalance: event.args.amount,
      updatedAt: event.block.timestamp,
    })
    .onConflictDoUpdate((row) => ({
      vaultBalance: row.vaultBalance + event.args.amount,
      updatedAt: event.block.timestamp,
    }));
});

ponder.on("TokenVault:Withdraw", async ({ event, context }) => {
  await context.db.insert(vaultEvent).values({
    id: event.id,
    user: event.args.user,
    action: "WITHDRAW",
    amount: event.args.amount,
    blockNumber: event.block.number,
    timestamp: event.block.timestamp,
    txHash: event.transaction.hash,
  });

  await context.db
    .insert(account)
    .values({
      address: event.args.user,
      balance: 0n,
      vaultBalance: -event.args.amount,
      updatedAt: event.block.timestamp,
    })
    .onConflictDoUpdate((row) => ({
      vaultBalance: row.vaultBalance - event.args.amount,
      updatedAt: event.block.timestamp,
    }));
});
