import { parseAbi } from "viem";

export const TokenVaultAbi = parseAbi([
  "event Deposit(address indexed user, uint256 amount)",
  "event Withdraw(address indexed user, uint256 amount)",
]);