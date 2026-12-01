/** Balancer V2 Vault + PHUX routeFinder — minimal write/decode ABIs. */
export const routeFinderAbi = [
  {
    type: "function",
    name: "poolsByTokenCount",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "poolsByToken",
    stateMutability: "view",
    inputs: [
      { name: "token", type: "address" },
      { name: "index", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bytes32" }],
  },
] as const;

export const vaultSwapAbi = [
  {
    type: "function",
    name: "swap",
    stateMutability: "payable",
    inputs: [
      {
        name: "singleSwap",
        type: "tuple",
        components: [
          { name: "poolId", type: "bytes32" },
          { name: "kind", type: "uint8" },
          { name: "assetIn", type: "address" },
          { name: "assetOut", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "userData", type: "bytes" },
        ],
      },
      {
        name: "funds",
        type: "tuple",
        components: [
          { name: "sender", type: "address" },
          { name: "fromInternalBalance", type: "bool" },
          { name: "recipient", type: "address" },
          { name: "toInternalBalance", type: "bool" },
        ],
      },
      { name: "limit", type: "uint256" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amountCalculated", type: "uint256" }],
  },
] as const;

export const vaultJoinAbi = [
  {
    type: "function",
    name: "joinPool",
    stateMutability: "payable",
    inputs: [
      { name: "poolId", type: "bytes32" },
      { name: "sender", type: "address" },
      { name: "recipient", type: "address" },
      {
        name: "request",
        type: "tuple",
        components: [
          { name: "assets", type: "address[]" },
          { name: "maxAmountsIn", type: "uint256[]" },
          { name: "userData", type: "bytes" },
          { name: "fromInternalBalance", type: "bool" },
        ],
      },
    ],
    outputs: [],
  },
] as const;

export const vaultExitAbi = [
  {
    type: "function",
    name: "exitPool",
    stateMutability: "nonpayable",
    inputs: [
      { name: "poolId", type: "bytes32" },
      { name: "sender", type: "address" },
      { name: "recipient", type: "address" },
      {
        name: "request",
        type: "tuple",
        components: [
          { name: "assets", type: "address[]" },
          { name: "minAmountsOut", type: "uint256[]" },
          { name: "userData", type: "bytes" },
          { name: "toInternalBalance", type: "bool" },
        ],
      },
    ],
    outputs: [],
  },
] as const;