import { createConfig, rateLimit } from "ponder";
import { http } from "viem";
import { StudyTokenAbi } from "./abis/StudyTokenAbi";
import { TokenVaultAbi } from "./abis/TokenVaultAbi";

export default createConfig({
  chains: {
    sepolia: {
      id: 11155111,
      pollingInterval: 12_000,
      rpc: rateLimit(http(process.env.PONDER_RPC_URL_11155111!), {
        requestsPerSecond: 3,
      }),
      ethGetLogsBlockRange: 5000,
    },
  },
  contracts: {
    StudyToken: {
      chain: "sepolia",
      abi: StudyTokenAbi,
      address: "0x209D6d1050D5F400dC020fCeed1E72741015da66",
      startBlock: 11929990,
    },
    TokenVault: {
      chain: "sepolia",
      abi: TokenVaultAbi,
      address: "0x4Ede20c6cbeb9Ea5751a3346849559A27d574da2",
      startBlock: 12275900,
    },
  },
});
