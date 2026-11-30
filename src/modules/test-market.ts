/** Pulse testnet market card — shelf id. Chain calls live in chain/testMarket.ts. */

export const TEST_MARKET_ID = "trade-test-market" as const;

export const TEST_MARKET_MODULE = {
  id: TEST_MARKET_ID,
  type: "test-market" as const,
  label: "Test market",
  law: "Pulse testnet · deploy a coin · open a pool · swap it",
} as const;

export type TestMarketNodeData = {
  label: string;
  law: string;
};

export function defaultTestMarketNodeData(): TestMarketNodeData {
  return {
    label: TEST_MARKET_MODULE.label,
    law: TEST_MARKET_MODULE.law,
  };
}
